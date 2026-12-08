#!/usr/bin/env python3
"""
Step 4 of the hair pipeline: fits every raw hairstyle onto every head.

    npm run fit-hair            (or: python scripts/fit_hair.py)

Needs numpy, scipy and svgpathtools (pip install -r scripts/requirements.txt).

For each SVG in assets/hair_raw/ (drawn on the base head named in assets/landmarks.json):

  1. Every path is read with all its points: line ends, Bezier control points, arcs (turned into cubic
     Beziers first), and basic shapes (rect, circle, ellipse, line, polyline, polygon, turned into paths).
     Any transform on the element or its groups, and a viewBox other than the 512 frame, is applied first.
  2. A thin-plate-spline warp (scipy RBFInterpolator, kernel='thin_plate_spline') is fitted from the base
     head's six landmarks, and twelve points along its skull outline (skull_anchors), to each head's same points, plus the four corners of the frame held still, so the warp
     stays local to the head and long hair is not flung about far from it. Every point goes through it.
  3. The file is written to assets/hair_fitted/<style>_<head>.svg with the same groups, ids, fills,
     strokes and stroke widths. Only the path data changes, and shapes become paths. Each colour also gets
     a style= with a CSS variable (main colour: var(--hair-color,<colour>); its shades: color-mix() of it),
     so the game can dye the hair. The fill/stroke attributes stay as they are and look identical without it.

Heads: the adult heads in assets/landmarks.json (a head with no SVG, null landmarks, is skipped). The game's `kid`
head is measured here the same way, but a style is fitted to it only when it is a children's style: the raw SVG's root
has data-kids="true". Every other style is for grown-ups only; a child whose style it is wears another until 14
(dressFor in js/CharacterAvatar.js), and the creator and salon do not offer it for a child.

It also writes:
  assets/hair_manifest.json      what the game reads (js/avatar/fittedHair.js loads it): every hairstyle, its name,
                                 whether it is clipped to the head, and the heads it was fitted to. A style added to
                                 assets/hair_raw/ is in the game as soon as this has run.
  scripts/debug_hair_fit.html    every style on every head, to check by eye

clipToHead: a buzz cut or skin fade must hug the skull, never stand off it, so the game clips the whole style
to the head's skin. It is on when the raw file's name contains "fade" or "buzz", or the raw SVG's root has
data-clip-to-head="true"; data-clip-to-head="false" turns it off whatever the name.

If assets/hair_raw/ is empty, it first writes a simple test hairstyle there (test_cap.svg), drawn from the
base head's landmarks, so the pipeline can be checked end to end.
"""
import colorsys, json, math, os, re, sys
import xml.etree.ElementTree as ET

try:
    import numpy as np
    from scipy.interpolate import RBFInterpolator
    from svgpathtools import Arc
    from svgpathtools.parser import parse_transform
except ImportError as err:
    sys.exit(f'{err}\nInstall the pipeline\'s Python packages first:  pip install -r scripts/requirements.txt')

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import extract_landmarks as EL  # noqa: E402  (the same measuring as the landmarks)

ASSETS = os.path.join(ROOT, 'assets')
RAW = os.path.join(ASSETS, 'hair_raw')
FITTED = os.path.join(ASSETS, 'hair_fitted')
HEADS = os.path.join(ASSETS, 'heads')
LANDMARKS = os.path.join(ASSETS, 'landmarks.json')
MANIFEST = os.path.join(ASSETS, 'hair_manifest.json')
DEBUG_HTML = os.path.join(HERE, 'debug_hair_fit.html')

POINTS = EL.POINTS
EXTRA_HEADS = ['kid']  # game heads measured here rather than kept in landmarks.json
KID_HEADS = {'kid'}  # fitted only for a style marked data-kids="true"
LAYERS = ['hair_back', 'hair_base', 'hair_bangs', 'hair_lines']


LEGACY = 500  # the frame older packs were drawn on: a 500x500 version of the base head
LEGACY_SCALE = 512 / LEGACY  # 1.024: onto the 512 head canvas (FRAME)


def upscale_legacy(root):
    """
    A hairstyle drawn on the legacy 500x500 frame -> the 512x512 head canvas, 1:1: the viewBox (and width and
    height) become 512, and everything in it is wrapped in one <g transform="scale(1.024)">, the paths left as drawn.
    The <svg> is marked data-drawn-at="500". -> whether it was changed (a 512 file is left alone).
    """
    vb = [float(v) for v in re.split(r'[\s,]+', (root.get('viewBox') or '').strip())] if root.get('viewBox') else None
    if vb != [0, 0, LEGACY, LEGACY]:
        return False
    inner = [c for c in list(root) if isinstance(c.tag, str)]
    at = list(root).index(inner[0]) if inner else len(root)
    wrap = ET.Element(f'{NS}g', {'transform': f'scale({LEGACY_SCALE:g})'})
    for c in inner:
        root.remove(c)
        wrap.append(c)
    wrap.text, wrap.tail = '\n', '\n'
    root.insert(at, wrap)
    root.set('viewBox', f'0 0 {FRAME} {FRAME}')
    root.set('width', str(FRAME))
    root.set('height', str(FRAME))
    root.set('data-drawn-at', str(LEGACY))
    return True


def normalize_ids(root):
    """Packs that name the layers 'hair-back' etc. get the ids the game uses ('hair_back'). -> whether any changed."""
    changed = False
    for g in root.iter(f'{NS}g'):
        gid = g.get('id') or ''
        if gid.replace('-', '_') in LAYERS and gid not in LAYERS:
            g.set('id', gid.replace('-', '_'))
            changed = True
    return changed
FRAME = 512
PINS = [(0, 0), (FRAME, 0), (0, FRAME), (FRAME, FRAME)]  # held still: the warp fades out toward the frame's corners
SVG = 'http://www.w3.org/2000/svg'
NS = f'{{{SVG}}}'
ET.register_namespace('', SVG)
ET.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
OUTLINE = '#23140f'  # the heads' outline colour: left as it is, never dyed
SHAPES = {'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon'}
GEOMETRY = {'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points', 'd', 'transform'}

# ---------- Landmarks ----------


def load_heads():
    """-> (base head name, {head name: 6x2 array of landmarks}, [skipped names])."""
    with open(LANDMARKS, encoding='utf-8') as f:
        data = json.load(f)
    base = data.get('base_head')
    if not base:
        sys.exit('assets/landmarks.json has no base_head: run scripts/extract_landmarks.py first')
    heads, skipped = {}, []
    for name, marks in data.items():
        if not isinstance(marks, dict):  # base_head, base_head_pinned
            continue
        if any(marks[p]['x'] is None for p in POINTS) or not os.path.exists(os.path.join(HEADS, f'{name}.svg')):
            skipped.append(name)
            continue
        heads[name] = np.array([[marks[p]['x'], marks[p]['y']] for p in POINTS], float)
    for name in EXTRA_HEADS:
        path = os.path.join(HEADS, f'{name}.svg')
        if name not in heads and os.path.exists(path):
            marks, _ = EL.landmarks(EL.scan(EL.head_polys(path)), EL.stored_chin(path))
            heads[name] = np.array([[marks[p]['x'], marks[p]['y']] for p in POINTS], float)
    if base not in heads:
        sys.exit(f'the base head {base!r} has no landmarks')
    for name in heads:
        heads[name] = np.vstack([heads[name], skull_anchors(name, heads[name])])
        heads[name] = padded(heads[name], outline_pad(name))
    return base, heads, skipped


def outline_pad(name):
    """
    How far the head's drawn edge lies outside the outline the landmarks were measured on: half the outline path's
    stroke width. The adult heads draw their outline as a plain fill (0); the kid, toddler and baby heads stroke it
    5 wide, so their real edge is 2.5 further out and the hair has to reach that far to cover it.
    """
    with open(os.path.join(HEADS, f'{name}.svg'), encoding='utf-8') as f:
        m = re.search(r'<path[^>]*stroke-width:\s*([\d.]+)', f.read())
    return float(m.group(1)) / 2 if m else 0.0


def padded(pts, pad):
    """The landmarks and skull points pushed out by pad: away from the head's centre line, and the crown up."""
    if not pad:
        return pts
    pts = pts.copy()
    cx = pts[0][0]
    pts[0][1] -= pad  # crown_top
    for k in range(2, len(pts)):  # forehead_mid (1) is on the face, not the edge
        pts[k][0] += pad if pts[k][0] > cx else -pad
    return pts


SKULL = [0.08, 0.2, 0.35, 0.5, 0.65]  # rows down the skull, as a fraction of the way from the crown to the ears


def skull_anchors(name, marks):
    """
    Extra points that pin the hair to this head's own skull, so a style sits on it the way it sits on the base head.
    The six landmarks only fix the crown, the brow and where the ears attach; two heads can agree on all six and still
    differ in between (a rounder or flatter top, wider temples, ears set lower), and then the hair stood off the skull
    or left skin showing at its edge. These are the outline's left and right edges at fixed fractions of the way from
    the crown down to the ears, plus one between the temple and the ear when they are far apart (the kid's ears sit
    low). Each head gets the same list in the same order, so point k on one head matches point k on every other.
    """
    rows = EL.scan(EL.head_polys(os.path.join(HEADS, f'{name}.svg')))
    ys = sorted(rows)
    near = lambda v: min(ys, key=lambda y: abs(y - v))
    top, temple, ear = marks[0][1], marks[2][1], marks[4][1]
    out = []
    for f in SKULL + ['between']:
        y = near((temple + ear) / 2 if f == 'between' else top + f * (ear - top))
        out += [(rows[y][0], y), (rows[y][1], y)]
    return np.array(out, float)


def warp_for(src, dst):
    """A function mapping an (n, 2) array of base-head points onto a head, by thin-plate spline."""
    pins = np.array(PINS, float)
    rbf = RBFInterpolator(np.vstack([src, pins]), np.vstack([dst, pins]), kernel='thin_plate_spline')
    return lambda pts: rbf(pts) if len(pts) else pts

# ---------- Reading paths ----------

TOKEN = re.compile(r'[MmLlHhVvQqTtCcSsAaZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?')
ARGS = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'Q': 4, 'T': 2, 'C': 6, 'S': 4, 'A': 7, 'Z': 0}


def arc_to_cubics(p0, rx, ry, rot, large, sweep, p1):
    """An SVG arc -> a list of cubic segments [(c1, c2, end), ...], via svgpathtools, one per <= 45 degrees."""
    if rx == 0 or ry == 0 or p0 == p1:
        return [(p0, p1, p1)]
    arc = Arc(complex(*p0), complex(abs(rx), abs(ry)), rot, bool(large), bool(sweep), complex(*p1))
    n = max(1, math.ceil(abs(arc.delta) / 45))
    out = []
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        a, b = arc.point(t0), arc.point(t1)
        da, db = arc.derivative(t0) * (t1 - t0), arc.derivative(t1) * (t1 - t0)
        c1, c2 = a + da / 3, b - db / 3  # Hermite -> Bezier
        out.append(((c1.real, c1.imag), (c2.real, c2.imag), (b.real, b.imag)))
    return out


def parse_d(d):
    """Path data -> a list of absolute commands: ('M', p) ('L', p) ('Q', c, p) ('C', c1, c2, p) ('Z',).
    H/V become L, S/T become C/Q with their reflected control point, arcs become cubics."""
    toks, i = TOKEN.findall(d or ''), 0
    out, pos, start, cmd, last_c, last_q = [], (0.0, 0.0), (0.0, 0.0), None, None, None
    while i < len(toks):
        if toks[i].isalpha():
            cmd = toks[i]
            i += 1
        elif cmd is None:
            raise ValueError('path data does not start with a command')
        c, rel = cmd.upper(), cmd.islower()
        if c == 'Z':
            out.append(('Z',))
            pos, last_c, last_q = start, None, None
            continue
        n = ARGS[c]
        if i + n > len(toks):
            break
        v = [float(t) for t in toks[i:i + n]]
        i += n
        ox, oy = pos if rel else (0.0, 0.0)
        pt = lambda k: (ox + v[k], oy + v[k + 1])
        if c == 'M':
            pos = start = pt(0)
            out.append(('M', pos))
            cmd = 'l' if rel else 'L'
            last_c = last_q = None
        elif c in 'LHV':
            if c == 'L':
                pos = pt(0)
            elif c == 'H':
                pos = ((ox if rel else 0) + v[0], pos[1])
            else:
                pos = (pos[0], (oy if rel else 0) + v[0])
            out.append(('L', pos))
            last_c = last_q = None
        elif c in 'QT':
            ctrl = pt(0) if c == 'Q' else ((2 * pos[0] - last_q[0], 2 * pos[1] - last_q[1]) if last_q else pos)
            pos = pt(2) if c == 'Q' else pt(0)
            out.append(('Q', ctrl, pos))
            last_q, last_c = ctrl, None
        elif c in 'CS':
            c1 = pt(0) if c == 'C' else ((2 * pos[0] - last_c[0], 2 * pos[1] - last_c[1]) if last_c else pos)
            c2 = pt(2) if c == 'C' else pt(0)
            pos = pt(4) if c == 'C' else pt(2)
            out.append(('C', c1, c2, pos))
            last_c, last_q = c2, None
        else:  # A
            end = (ox + v[5], oy + v[6])
            for c1, c2, p in arc_to_cubics(pos, v[0], v[1], v[2], v[3], v[4], end):
                out.append(('C', c1, c2, p))
            pos, last_c, last_q = end, None, None
    return out


def shape_d(el, tag):
    """A basic shape's outline as path data."""
    g = lambda k, dflt=0.0: float(el.get(k, dflt) or dflt)
    if tag == 'rect':
        x, y, w, h = g('x'), g('y'), g('width'), g('height')
        rx, ry = el.get('rx'), el.get('ry')
        rx = float(rx if rx is not None else ry or 0)
        ry = float(ry if ry is not None else rx)
        rx, ry = min(rx, w / 2), min(ry, h / 2)
        if not rx or not ry:
            return f'M{x} {y}H{x + w}V{y + h}H{x}Z'
        return (f'M{x + rx} {y}H{x + w - rx}A{rx} {ry} 0 0 1 {x + w} {y + ry}V{y + h - ry}A{rx} {ry} 0 0 1 {x + w - rx} {y + h}'
                f'H{x + rx}A{rx} {ry} 0 0 1 {x} {y + h - ry}V{y + ry}A{rx} {ry} 0 0 1 {x + rx} {y}Z')
    if tag in ('circle', 'ellipse'):
        cx, cy = g('cx'), g('cy')
        rx, ry = (g('r'), g('r')) if tag == 'circle' else (g('rx'), g('ry'))
        return f'M{cx - rx} {cy}A{rx} {ry} 0 1 0 {cx + rx} {cy}A{rx} {ry} 0 1 0 {cx - rx} {cy}Z'
    if tag == 'line':
        return f'M{g("x1")} {g("y1")}L{g("x2")} {g("y2")}'
    nums = [float(t) for t in re.findall(r'[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?', el.get('points', ''))]
    pts = ' '.join(f'{nums[k]} {nums[k + 1]}' for k in range(0, len(nums) - 1, 2))
    return f'M{pts}' + ('Z' if tag == 'polygon' else '')


def points_of(cmds):
    return [p for c in cmds for p in c[1:]]


def with_points(cmds, pts):
    out, k = [], 0
    for c in cmds:
        n = len(c) - 1
        out.append((c[0], *pts[k:k + n]))
        k += n
    return out


def write_d(cmds):
    f = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.').replace('-0', '0') if abs(v) >= 0.005 else '0'
    return ' '.join(c[0] + (' '.join(f'{f(x)} {f(y)}' for x, y in c[1:])) for c in cmds)

# ---------- Transforms ----------


def viewbox_matrix(root):
    vb = [float(v) for v in re.split(r'[\s,]+', (root.get('viewBox') or f'0 0 {FRAME} {FRAME}').strip())]
    if vb == [0, 0, FRAME, FRAME]:
        return np.identity(3)
    s = min(FRAME / vb[2], FRAME / vb[3])  # xMidYMid meet
    tx = (FRAME - vb[2] * s) / 2 - vb[0] * s
    ty = (FRAME - vb[3] * s) / 2 - vb[1] * s
    print(f'  note: viewBox {vb} is mapped into the 512 frame (scale {s:.3f}); stroke widths are not rescaled')
    return np.array([[s, 0, tx], [0, s, ty], [0, 0, 1]])


def apply(m, pts):
    if not len(pts) or np.allclose(m, np.identity(3)):
        return np.array(pts, float).reshape(-1, 2)
    a = np.array(pts, float)
    return a @ m[:2, :2].T + m[:2, 2]

# ---------- Colours (so the game can dye the hair) ----------


def hex_rgb(c):
    c = c.strip().lower()
    if re.fullmatch(r'#[0-9a-f]{3}', c):
        c = '#' + ''.join(ch * 2 for ch in c[1:])
    return tuple(int(c[k:k + 2], 16) for k in (1, 3, 5)) if re.fullmatch(r'#[0-9a-f]{6}', c) else None


def dye(colour, main):
    """A colour of the hairstyle -> a CSS value that follows --hair-color, or None to leave it as it is."""
    rgb, m = hex_rgb(colour or ''), hex_rgb(main)
    if rgb is None or colour.lower() == OUTLINE or sum(rgb) < 3 * 40:  # outlines and near-blacks stay
        return None
    if rgb == m:
        return f'var(--hair-color,{main})'
    h1, l1, _ = colorsys.rgb_to_hls(*[v / 255 for v in rgb])
    h2, l2, _ = colorsys.rgb_to_hls(*[v / 255 for v in m])
    if min(abs(h1 - h2), 1 - abs(h1 - h2)) > 0.12:  # not a shade of the main colour: an accessory, kept
        return None
    if l1 <= l2:  # darker: the main colour mixed with black
        p = sum(c / max(1, mm) for c, mm in zip(rgb, m)) / 3 * 100
        return f'color-mix(in srgb,var(--hair-color,{main}) {round(min(100, p))}%,#000)'
    p = sum((255 - c) / max(1, 255 - mm) for c, mm in zip(rgb, m)) / 3 * 100  # lighter: mixed with white
    return f'color-mix(in srgb,var(--hair-color,{main}) {round(min(100, p))}%,#fff)'


def main_colour(root):
    """The main hair colour: the fill of the first filled shape in hair_base (or anywhere, failing that)."""
    for scope in [g for g in root.iter(f'{NS}g') if g.get('id') == 'hair_base'] + [root]:
        for el in scope.iter():
            fill = el.get('fill')
            if hex_rgb(fill or '') and fill.lower() != OUTLINE:
                return fill.lower()
    return '#8f4b29'

# ---------- Fitting one file ----------


def drawable(root):
    """[(element, its tag, the matrix to the 512 frame)] for every path and basic shape, in document order."""
    out = []

    def walk(el, m):
        t = el.get('transform')
        if t:
            m = m @ parse_transform(t)
        tag = el.tag.replace(NS, '')
        if tag == 'path' or tag in SHAPES:
            out.append((el, tag, m))
        for child in el:
            if isinstance(child.tag, str) and child.tag.replace(NS, '') not in ('defs', 'clipPath', 'mask', 'symbol'):
                walk(child, m)
    walk(root, viewbox_matrix(root))
    return out


ALL_HEADS = {}  # every head's landmarks, set by main(): a style is warped from the head it was drawn on


def fit_file(path, base, heads, root=None, adjust=None, source=None, name=None):
    """
    -> {head name: the fitted SVG text}. root: an already built SVG to fit instead of reading path (an older style,
    see legacy_root); adjust: a function given the (n, 2) points of each shape on the base head, returning them changed.
    """
    name = name or os.path.basename(path)[:-4]
    if root is None:
        parser = ET.XMLParser(target=ET.TreeBuilder(insert_comments=True))
        root = ET.parse(path, parser).getroot()
    normalize_ids(root)
    found = [g.get('id') for g in root.iter(f'{NS}g') if g.get('id') in LAYERS]
    missing = [l for l in LAYERS if l not in found]
    if missing:
        print(f'  warning: {name} has no {", ".join(missing)} group(s); the game draws what is there')
    main = main_colour(root)
    # Read every shape once, in the 512 frame of the base head.
    items = []
    for el, tag, m in drawable(root):
        cmds = parse_d(el.get('d') if tag == 'path' else shape_d(el, tag))
        pts = apply(m, points_of(cmds))
        items.append((el, tag, cmds, adjust(pts) if adjust and len(pts) else pts))
    # Colours: a style= that follows --hair-color, ahead of any style already there.
    for el in root.iter():
        if not isinstance(el.tag, str):
            continue
        css = []
        for prop in ('fill', 'stroke'):
            v = dye(el.get(prop), main)
            if v:
                css.append(f'{prop}:{v}')
        if css:
            el.set('style', ';'.join(css + ([el.get('style')] if el.get('style') else [])))
    # The head it was drawn on (data-drawn-on on the root; the base head if not given): the warp starts from it, so a
    # style keeps fitting when the base head changes.
    src = root.get('data-drawn-on') or base
    if src not in ALL_HEADS:
        sys.exit(f'{name}: drawn on head {src!r}, which has no landmarks')
    out = {}
    for head, dst in heads.items():
        warp = warp_for(ALL_HEADS[src], dst)
        for el, tag, cmds, pts in items:
            moved = warp(pts) if len(pts) else pts
            if tag != 'path':
                el.tag = f'{NS}path'
            for k in [k for k in el.attrib if k in GEOMETRY]:
                del el.attrib[k]
            el.set('d', write_d(with_points(cmds, [tuple(p) for p in moved])))
        for g in root.iter():  # transforms are applied to the points
            if isinstance(g.tag, str) and 'transform' in g.attrib:
                del g.attrib['transform']
        root.set('viewBox', f'0 0 {FRAME} {FRAME}')
        root.set('width', str(FRAME))
        root.set('height', str(FRAME))
        root.set('data-hair', name)
        root.set('data-head', head)
        root.set('data-fitted-from', src)
        out[head] = '<!-- Generated by scripts/fit_hair.py from %s: do not edit by hand. -->\n%s\n' % (
            source or f'assets/hair_raw/{name}.svg', ET.tostring(root, encoding='unicode'))
    return out

# ---------- A test hairstyle, when there are none ----------


def test_cap(base_marks):
    """A plain short cap built from the base head's landmarks, in the four layers."""
    P = dict(zip(POINTS, base_marks.tolist()))
    (cx, top), (_, fy) = P['crown_top'], P['forehead_mid']
    (tl, ty), (tr, _) = P['temple_left'], P['temple_right']
    (el, ey), (er, _) = P['ear_left'], P['ear_right']
    o = 6  # just outside the outline
    outer = (f'M{el - o} {ey + 6} C{el - o - 2} {ty} {tl - o} {ty - 40} {tl + 20} {top + 30} '
             f'C{cx - 70} {top - 22} {cx + 70} {top - 22} {tr - 20} {top + 30} C{tr + o} {ty - 40} {er + o + 2} {ty} {er + o} {ey + 6}')
    inner = (f'L{er - 10} {ey + 4} C{er - 10} {ty} {tr - 30} {fy + 4} {cx} {fy} C{tl + 30} {fy + 4} {el + 10} {ty} {el + 10} {ey + 4} Z')
    bangs = f'M{tl + 22} {fy + 2} Q{cx - 40} {fy + 26} {cx - 10} {fy + 12} Q{cx + 30} {fy + 30} {tr - 22} {fy + 2} Q{cx} {fy - 14} {tl + 22} {fy + 2} Z'
    return f'''<svg xmlns="{SVG}" viewBox="0 0 512 512" width="512" height="512" data-type="any" data-length="short">
  <!-- A test hairstyle written by scripts/fit_hair.py because assets/hair_raw/ was empty. -->
  <g id="hair_back"><path fill="#8f4b29" stroke="{OUTLINE}" stroke-width="6" stroke-linejoin="round" d="{outer} L{er} {ey + 20} Q{cx} {ey + 34} {el} {ey + 20} Z"/></g>
  <g id="hair_base"><path fill="#8f4b29" stroke="{OUTLINE}" stroke-width="6" stroke-linejoin="round" d="{outer} {inner}"/></g>
  <g id="hair_bangs"><path fill="#8f4b29" stroke="{OUTLINE}" stroke-width="6" stroke-linejoin="round" d="{bangs}"/></g>
  <g id="hair_lines" fill="none" stroke-linecap="round"><path stroke="#4a2414" stroke-width="3" d="M{cx - 30} {top + 12} Q{cx - 40} {top + 40} {cx - 46} {fy - 6} M{cx + 20} {top + 10} Q{cx + 24} {top + 40} {cx + 20} {fy - 8}"/></g>
</svg>
'''

# ---------- Older hairstyles, anchored to every adult head ----------
#
# The older hairstyles in assets/avatars/hair/ are drawn once, on the template face, and the game only scales and moves
# each as a whole to suit a head (js/avatar/hairFit.js). That cannot follow one face's temples and ears and not another's:
# sideburns stop short of the ear, or cut into the cheek. The styles listed in assets/hair_legacy_fit.json are instead put
# through this pipeline: placed on the base head exactly where the game draws them there, adjusted as that file says,
# then warped onto each adult head like any other style, with the same landmarks and skull anchors. The game draws those
# files on adult heads (each style keeps its id, so saves and the styles given out at random are unchanged); a child
# still wears the older drawing on the kid head.

LEGACY_CONFIG = os.path.join(ASSETS, 'hair_legacy_fit.json')
LEGACY_ART = os.path.join(ASSETS, 'avatars', 'hair')
AVATAR_MANIFEST_JS = os.path.join(ROOT, 'js', 'avatarManifest.js')


def avatar_manifest():
    """-> (the game's part manifest, its template face), read from js/avatarManifest.js."""
    with open(AVATAR_MANIFEST_JS, encoding='utf-8') as f:
        text = f.read()
    def grab(name):
        body = re.search(rf'export const {name} = (\{{.*?\n?\}});\n', text, re.S).group(1)
        body = re.sub(r'^(\s*)([A-Za-z_]\w*):', r'\1"\2":', body, flags=re.M)  # its part lists are keyed without quotes
        return json.loads(re.sub(r',(\s*[\]}])', r'\1', body))
    return grab('AVATAR_MANIFEST'), grab('AVATAR_TEMPLATE')


def game_fits(base, ids):
    """Where the game draws each older style on the base head (its run-time fit, js/avatar/hairFit.js), by id."""
    import subprocess
    parts, _ = avatar_manifest()
    head_id = next(h['id'] for h in parts['heads'] if h['file'].endswith(f'/{base}.svg'))
    out = subprocess.run(['node', os.path.join(HERE, 'legacy-base-fit.mjs'), head_id, *ids], capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def legacy_root(hair_id, base, tune, game=None):
    """
    An older style as a raw hairstyle on the base head: one hair_base layer (the game draws it behind the head and again
    in front of the face down to the chin, as it draws the older styles), placed exactly where the game draws it on
    that head (game: its run-time fit, scales sx, sy and offset tx, ty; the squashing of a tall top is left out), then
    moved by tune's dx, dy (frame units) and scaled by its scale and scale_y.
    """
    parts, T = avatar_manifest()
    head = next(h for h in parts['heads'] if h['file'].endswith(f'/{base}.svg'))
    fit, face = head['fit'], T['face']
    g = game or {'sx': fit['w'] / face['w'], 'sy': fit['w'] / face['w'], 'tx': fit['cx'], 'ty': fit['top']}
    k = g['sx'] * tune.get('scale', 1)
    sy = g['sy'] * tune.get('scale', 1) * tune.get('scale_y', 1)
    with open(os.path.join(LEGACY_ART, f'{hair_id}.svg'), encoding='utf-8') as f:
        art = re.search(r'<g id="art">(.*)</g>\s*</svg>', f.read(), re.S).group(1)
    for old, new in tune.get('recolor', {}).items():  # e.g. line work drawn in a reddish brown, set to the usual one
        art = re.sub(re.escape(old), new, art, flags=re.I)
    move = f'translate({g["tx"] + tune.get("dx", 0):g} {g["ty"] + tune.get("dy", 0):g}) scale({k:g} {sy:g}) translate(-256 {-face["top"]:g})'
    back, under = '', ''
    if tune.get('skull_fill'):
        # A cap of hair behind the head, its outline grown by skull_fill, from the crown down to where the ears attach:
        # the head hides it except where the style leaves a gap beside the skull.
        base_path = os.path.join(HEADS, f'{base}.svg')
        rows = EL.scan(EL.head_polys(base_path))
        ys = sorted(rows)
        m, pad = EL.landmarks(rows, EL.stored_chin(base_path))[0], tune['skull_fill']
        band = [y for y in ys if y <= m['ear_left']['y'] + 6]
        # Grown sideways only, from nothing at the crown to the full amount 16 below it, so it never shows over the top.
        grow = lambda y: pad * min(1, (y - band[0]) / 16)
        pts = [(rows[y][0] - grow(y), y) for y in band] + [(rows[y][1] + grow(y), y) for y in reversed(band)]
        d = f'M{pts[0][0]:.1f} {pts[0][1]:.1f}' + ''.join(f'L{x:.1f} {y:.1f}' for x, y in pts[1:]) + 'Z'
        main = re.search(r'var\(--hair-color,(#[0-9a-fA-F]{6})\)', art)
        fill = main.group(1) if main else '#2f1006'
        back = f'<path fill="{fill}" d="{d}"/>'
        inset = tune.get('skull_band', 0)
        if inset:
            # Also in front: a band of hair just inside the skull's outline on either side, under the style's own drawing,
            # so skin does not show at the temples between the style and the edge of the head.
            ease = lambda y: inset * min(1, (y - band[0]) / 16)
            for side in (0, 1):
                edge = [(rows[y][side], y) for y in band]
                sign = 1 if side == 0 else -1
                ring = [(x - sign * grow(y), y) for x, y in edge] + [(x + sign * ease(y), y) for x, y in reversed(edge)]
                under += f'<path fill="{fill}" d="M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in ring) + 'Z"/>'
    return ET.fromstring(f'<svg xmlns="{SVG}" viewBox="0 0 512 512" width="512" height="512"><g id="hair_back">{back}</g>'
                         f'<g id="hair_base">{under}<g transform="{move}">{art}</g></g><g id="hair_bangs"/><g id="hair_lines"/></svg>')


def legacy_adjust(tune, base_marks):
    """
    The changes to a style's shape that tune asks for, on the base head (frame units, y down):
      skull_fill: n  a cap of hair drawn behind the head, its outline grown by n, from the crown to the ears: fills gaps
               the style leaves beside the skull (pigtails tied away from the head).
      skull_band: n  with skull_fill, also a band of hair n wide just inside the skull's edge, drawn in front under the
               style, so skin does not show at the temples between the style and the edge of the head.
      recolor: {"#from": "#to"}  colors in the drawing replaced (for line work that does not match the other styles).
      front_cut: y  the style is drawn in front of the face only above y; below it, only behind the head, so locks that
               would hang over the cheeks or eyes sit behind the face instead (the head hides them).
      shorten: [{"below": y, "k": f, "beyond": d, "within": e}] points lower than y, and between d and e from the head's
               center line, are drawn up toward y (k=0.5 halves how far they hang below it): sideburns, side locks or wisps
               made shorter. The change eases off over "soft" units (12) past d and e, so a curl bends rather than kinks.
               "only": "left" or "right" limits it to one side.
    """
    rules = tune.get('shorten', [])
    if not rules:
        return None
    cx = base_marks[0][0]

    def adjust(pts):
        pts = np.array(pts, float)
        for r in rules:
            off = pts[:, 0] - cx
            d = np.abs(off)
            soft = r.get('soft', 12)
            # How much each point takes the change: all of it inside [beyond, within], easing to none over `soft` outside.
            w = np.clip((d - r.get('beyond', 0)) / soft + 1, 0, 1) * np.clip((r.get('within', 1e9) - d) / soft + 1, 0, 1)
            if r.get('only') == 'left':
                w *= off < 0
            elif r.get('only') == 'right':
                w *= off > 0
            low = pts[:, 1] > r['below']
            k = 1 - w[low] * (1 - r['k'])
            pts[low, 1] = r['below'] + (pts[low, 1] - r['below']) * k
        return pts
    return adjust


def fit_legacy(base, heads, styles, written):
    """Fits every older style listed in assets/hair_legacy_fit.json to the adult heads; adds them to styles."""
    if not os.path.exists(LEGACY_CONFIG):
        return
    with open(LEGACY_CONFIG, encoding='utf-8') as f:
        config = json.load(f)['styles']
    parts, _ = avatar_manifest()
    by_id = {p['id']: p for p in parts['hair']}
    adults = {h: m for h, m in heads.items() if h not in KID_HEADS}
    game = game_fits(base, list(config))
    for hair_id, tune in config.items():
        print(f'{hair_id} (older style):')
        root = legacy_root(hair_id, base, tune, game.get(hair_id))
        fitted = fit_file(os.path.join(LEGACY_ART, f'{hair_id}.svg'), base, adults, root=root,
                          adjust=legacy_adjust(tune, heads[base]), source=f'assets/avatars/hair/{hair_id}.svg (see assets/hair_legacy_fit.json)')
        for head, text in fitted.items():
            out = f'{hair_id}_{head}.svg'
            with open(os.path.join(FITTED, out), 'w', encoding='utf-8') as f:
                f.write(text)
            written.add(out)
        tags = by_id[hair_id].get('tags', {})
        styles[hair_id] = {'name': by_id[hair_id].get('label') or label(hair_id), 'clipToHead': False, 'kids': False,
                           'legacy': True, 'length': tags.get('length', 'short'), 'type': 'any', 'heads': sorted(fitted)}
        if 'front_cut' in tune:
            # The line, on each head, below which the style is drawn only behind the head: where the base head's line
            # lands on that head, at its centre.
            cx = heads[base][0][0]
            styles[hair_id]['frontCut'] = {h: round(float(warp_for(heads[base], heads[h])(np.array([[cx, tune['front_cut']]]))[0][1]), 1)
                                           for h in sorted(fitted)}
        print(f'  -> {len(fitted)} fitted: ' + ', '.join(sorted(fitted)))

# ---------- Outputs for the game and for checking ----------


def label(name):
    """'space_buns' -> 'Space Buns'."""
    return ' '.join(w.capitalize() for w in name.split('_') if w)


def clip_to_head(name, root):
    flag = (root.get('data-clip-to-head') or '').strip().lower()
    if flag in ('true', 'false'):
        return flag == 'true'
    return bool(re.search(r'fade|buzz', name))


def for_kids(root):
    """Whether a style is also a children's style: data-kids="true" on the raw SVG's root. Otherwise it is for adults only."""
    return (root.get('data-kids') or '').strip().lower() == 'true'


def write_manifest(base, styles):
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump({'generatedBy': 'scripts/fit_hair.py (do not edit by hand)', 'baseHead': base,
                   'hairstyles': [{'id': k, **v} for k, v in styles.items()]}, f, indent=2)
        f.write('\n')


def debug_page(base, heads, skipped, styles):
    head_svg = {}
    for h in list(heads) + skipped:
        p = os.path.join(HEADS, f'{h}.svg')
        if os.path.exists(p):
            inner = re.sub(r'^.*?<svg[^>]*>|</svg>\s*$', '', open(p, encoding='utf-8').read(), flags=re.S)
            head_svg[h] = re.sub(r'id="([^"]+)"', lambda m: f'id="{h}-head-{m.group(1)}"', inner)

    def groups(svg_text):
        found = {}
        for gid in LAYERS:
            m = re.search(rf'<g [^>]*id="{gid}".*?</g>|<g [^>]*id="{gid}"[^>]*/>', svg_text, flags=re.S)
            found[gid] = re.sub(r'\sid="[^"]+"', '', m.group(0)) if m else ''
        return found

    cols = list(heads) + skipped
    rows = []
    for style in styles:
        cells = []
        for h in cols:
            if h not in heads:
                cells.append(f'<td class="none">no head SVG<br>for <code>{h}</code></td>')
                continue
            if h not in styles[style]['heads']:
                cells.append('<td class="none">adults only</td>')
                continue
            g = groups(open(os.path.join(FITTED, f'{style}_{h}.svg'), encoding='utf-8').read())
            back, front = g['hair_back'], g['hair_base'] + g['hair_bangs'] + g['hair_lines']
            if styles[style]['clipToHead']:  # as the game draws it: clipped to this head's skin
                clip = f'clip-{style}-{h}'
                skin = re.search(rf'<path[^>]*id="{h}-head-skin"[^>]*/>', head_svg[h]).group(0)
                skin = re.sub(r'\s(id|style)="[^"]*"', '', skin)
                back = f'<clipPath id="{clip}">{skin}</clipPath><g clip-path="url(#{clip})">{back}</g>'
                front = f'<g clip-path="url(#{clip})">{front}</g>'
            cells.append(f'<td><svg viewBox="80 60 352 352" role="img" aria-label="{style} on {h}">{back}<g>{head_svg[h]}</g>'
                         f'{front}</svg></td>')
        tag = '<br><small>clipped to head</small>' if styles[style]['clipToHead'] else ''
        rows.append(f'<tr><th scope="row">{style}{tag}</th>{"".join(cells)}</tr>')
    head_row = ''.join(f'<th scope="col">{h}{" (base)" if h == base else ""}</th>' for h in cols)
    swatches = ''.join(f'<button type="button" data-c="{c}" style="background:{c}" aria-label="dye {n}"></button>'
                       for n, c in [('as drawn', ''), ('black', '#1f1a17'), ('blonde', '#e2c27a'), ('ginger', '#c4602d'), ('blue', '#3d6fd8')])
    with open(DEBUG_HTML, 'w', encoding='utf-8') as f:
        f.write(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hair fit matrix</title>
<style>
  :root {{ --bg: #f4f4f6; --card: #ffffff; --ink: #1d1d22; --muted: #6b6b76; --line: #dcdce2; --skin-color: #e2b48c; }}
  @media (prefers-color-scheme: dark) {{ :root {{ --bg: #16161a; --card: #222228; --ink: #ececf1; --muted: #a0a0ab; --line: #3a3a44; }} }}
  body {{ margin: 0; padding: 20px 16px 40px; background: var(--bg); color: var(--ink); font: 14px/1.4 system-ui, sans-serif; }}
  h1 {{ font-size: 20px; margin: 0 0 4px; }}
  p {{ margin: 0 0 12px; color: var(--muted); max-width: 75ch; }}
  .wrap {{ overflow-x: auto; }}
  table {{ border-collapse: separate; border-spacing: 8px; }}
  th {{ font-weight: 600; text-align: left; white-space: nowrap; }}
  th[scope=row] {{ position: sticky; left: 0; background: var(--bg); padding-right: 6px; }}
  td {{ background: #c9ced8; border-radius: 8px; padding: 0; width: 180px; }}
  td svg {{ display: block; width: 180px; height: 180px; }}
  td.none {{ background: var(--card); border: 2px dashed var(--line); color: var(--muted); text-align: center; font-size: 12px; }}
  .dye {{ display: flex; gap: 8px; align-items: center; margin-bottom: 12px; }}
  .dye button {{ width: 26px; height: 26px; border-radius: 50%; border: 2px solid var(--line); cursor: pointer; }}
  .dye button[data-c=""] {{ background: #8f4b29 !important; }}
</style>
</head>
<body>
<h1>Hair fit matrix</h1>
<p>Generated by <code>scripts/fit_hair.py</code>: every hairstyle in <code>assets/hair_raw/</code>, warped from the base head
(<code>{base}</code>) onto each head. Drawn as the game draws it: <code>hair_back</code> behind the head, then
<code>hair_base</code>, <code>hair_bangs</code> and <code>hair_lines</code> in front. Check for scalp showing between hair and head,
and for hair cutting into the face or ears.</p>
<div class="dye">Dye: {swatches}</div>
<div class="wrap"><table>
<tr><th></th>{head_row}</tr>
{chr(10).join(rows)}
</table></div>
<script>
  for (const b of document.querySelectorAll('.dye button'))
    b.addEventListener('click', () => b.dataset.c ? document.body.style.setProperty('--hair-color', b.dataset.c) : document.body.style.removeProperty('--hair-color'));
</script>
</body>
</html>
''')

# ---------- Main ----------


def main():
    base, heads, skipped = load_heads()
    ALL_HEADS.update(heads)
    os.makedirs(RAW, exist_ok=True)
    os.makedirs(FITTED, exist_ok=True)
    raws = sorted(f for f in os.listdir(RAW) if f.lower().endswith('.svg'))
    if not raws:
        with open(os.path.join(RAW, 'test_cap.svg'), 'w', encoding='utf-8') as f:
            f.write(test_cap(heads[base]))
        raws = ['test_cap.svg']
        print('assets/hair_raw/ was empty: wrote a test hairstyle, test_cap.svg')
    styles, written = {}, set()
    for raw in raws:
        name = re.sub(r'[^a-z0-9]+', '_', raw[:-4].lower()).strip('_')
        print(f'{name}:')
        root = ET.parse(os.path.join(RAW, raw)).getroot()
        kids = for_kids(root)
        targets = {h: m for h, m in heads.items() if kids or h not in KID_HEADS}
        fitted = fit_file(os.path.join(RAW, raw), base, targets)
        # A style traced from a PNG has its own version for each head (which hair is in front of the head and which
        # behind depends on that head's jaw, ears and shoulders): assets/hair_raw/heads/<style>/<head>.svg.
        per = os.path.join(RAW, 'heads', raw[:-4])
        for head in targets:
            own = os.path.join(per, f'{head}.svg')
            if os.path.exists(own):
                fitted[head] = fit_file(own, base, {head: heads[head]}, name=raw[:-4])[head]
        for head, text in fitted.items():
            out = f'{name}_{head}.svg'
            with open(os.path.join(FITTED, out), 'w', encoding='utf-8') as f:
                f.write(text)
            written.add(out)
        styles[name] = {'name': root.get('data-name') or label(name), 'clipToHead': clip_to_head(name, root), 'kids': kids,
                        'length': root.get('data-length', 'short'), 'type': root.get('data-type', 'any'), 'heads': sorted(fitted)}
        styles[name]['gender'] = root.get('data-gender', 'any')  # whose style: 'male', 'female' or 'any' (offered, and given at random, by gender)
        if root.get('data-elder'):  # an elder's style (data-elder="female"): what older women are drawn with (curation.ELDER_HAIR)
            styles[name]['elder'] = root.get('data-elder')
        if root.get('data-elder-ok'):  # a style also worn in old age (data-elder-ok="male"): given to the young too, and in the elder list
            styles[name]['elderOk'] = root.get('data-elder-ok')
        if root.get('data-min-age'):  # a grown-up style: not offered to anyone younger (data-min-age="13" on the raw SVG)
            styles[name]['minAge'] = int(root.get('data-min-age'))
        if os.path.exists(os.path.join(LEGACY_ART, f'{name}.svg')):
            # An older style redrawn as a picture under its own id: grown-ups wear the new drawing, and it keeps its
            # place among the older styles (a child still wears the older drawing on the kid head), as fit_legacy's do.
            styles[name].update({'legacy': True, 'redrawn': True, 'type': 'any'})
            styles[name].pop('minAge', None)
        print(f'  -> {len(fitted)} fitted: ' + ', '.join(sorted(fitted)))
    fit_legacy(base, heads, styles, written)
    # Fitted files whose raw hairstyle has gone are removed, so the folder matches the index.
    for f in os.listdir(FITTED):
        if f.endswith('.svg') and f not in written:
            os.remove(os.path.join(FITTED, f))
            print(f'removed {f} (no raw hairstyle for it any more)')
    write_manifest(base, styles)
    debug_page(base, heads, skipped, styles)
    if skipped:
        print(f'skipped (no head SVG): {", ".join(skipped)}')
    print(f'wrote {len(written)} file(s) to assets/hair_fitted/, assets/hair_manifest.json and scripts/debug_hair_fit.html')


if __name__ == '__main__':
    main()
