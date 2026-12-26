# The buildings of a generated town, drawn from PixelLab building kits: each type the town's map asks for
# (tools/citygen.js writes the list, assets/wip/cities/<town>-buildings.json) becomes one picture in the town's art
# folder, and its tileset's props in data/tilesets.yaml (between the `>>> tools/buildings.py <town>` and `<<<` lines)
# are rewritten to match (`propdir`: the folder the tileset reaches the art by, for a town laid into the w1 tileset).
# The town's paving and planks are the kits' floors.
#   python3 tools/buildings.py assets/wip/cities/zhomelonga-buildings.json
#
# A kit (create_building_kit, square_topdown, 64 px, ground at 90 degrees, three wall tiles at 48.19 degrees) is 80
# pieces on a 102x246 canvas; a square's floor is (19, 163)-(83, 227), and a wall stands 128 px (two squares). A
# building w squares wide and d deep is its wall pieces round the footprint and its roof pieces over it, lifted the
# wall's height: the picture covers d+2 rows, the roof above and the front wall below, as the map's squares do.
# Doors: `single` (one square, the halves of the kit's two doorway pieces), `double` (both), `none`; a closed door from DOORS fills the opening. A kit's `roof` (a kit folder) takes the roof pieces from another kit. Windows are
# painted on the front wall by the kit's style (`slit`, `arch`, `none`: the kit's own). City walls: `wall_h_l|m|r` (a run's west end, middle,
# east end: the walk over a two-square face) and `wall_v_n|m` (a north-south run's north end and middle: the walk). A kit with a
# `wallset` (a PixelLab cliff set of its wall) has them cut from that instead, with corners, a gate arch, towers and a keep
# (tools/wallcut.py). A sprite with a `picture` is one PixelLab picture of the whole building (tools/housepic.py).
import json, os, re, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import housepic, wallcut

CELL, LIFT, FX, FY = 64, 128, 19, 163          # square size, wall height, floor origin on a piece's canvas
# Piece indices (the kit's placement rules).
WALL = {('N',): 1, ('E',): 2, ('S',): 3, ('W',): 4, ('N', 'W'): 12, ('E', 'N'): 9, ('S', 'W'): 11, ('E', 'S'): 10,
        ('N', 'S'): 54, ('E', 'W'): 55, ('N', 'S', 'W'): 51, ('E', 'N', 'S'): 49, ('E', 'N', 'W'): 50, ('E', 'S', 'W'): 52,
        ('E', 'N', 'S', 'W'): 53}
DOOR_A, DOOR_B, FLOOR, FLAT = 36, 37, 0, 44
ROOF = {'interior': 79, 'N': 60, 'E': 61, 'S': 62, 'W': 63, 'NE': 64, 'SE': 65, 'SW': 66, 'NW': 67,
        'ridgeEW': 72, 'ridgeNS': 73, 'endE': 74, 'endW': 75, 'endN': 76, 'endS': 77, 'peak': 78}
MX, MY = 24, 200                                 # margins round a footprint while drawing
SINGLE, JAMB = 46, (38, 30, 24, 255)           # a single doorway's width (a figure is ~44 px), its frame
DOORS = "assets/wip/cities/doors"             # closed door art (create_map_object, 2026-12-09)

_cache = {}
def piece(kit, i):
    k = (kit['dir'], i)
    if k not in _cache: _cache[k] = Image.open(os.path.join(kit['dir'], f'p{i}.png')).convert('RGBA')
    return _cache[k]

def door_single(kit):
    a, b = piece(kit, DOOR_A), piece(kit, DOOR_B)
    out = a.copy(); mid = FX + CELL // 2
    out.paste(b.crop((mid, 0, b.width, b.height)), (mid, 0))
    return out

def mask(x, y, w, d):
    m = []
    if x == w - 1: m.append('E')
    if y == 0: m.append('N')
    if y == d - 1: m.append('S')
    if x == 0: m.append('W')
    return tuple(m)

def roof_piece(x, y, w, d):
    if w == 1 and d == 1: return ROOF['peak']
    if d == 1: return ROOF['endW'] if x == 0 else ROOF['endE'] if x == w - 1 else ROOF['ridgeEW']
    if w == 1: return ROOF['endN'] if y == 0 else ROOF['endS'] if y == d - 1 else ROOF['ridgeNS']
    n, s, wv, e = y == 0, y == d - 1, x == 0, x == w - 1
    if n and wv: return ROOF['NW']
    if n and e: return ROOF['NE']
    if s and wv: return ROOF['SW']
    if s and e: return ROOF['SE']
    return ROOF['N'] if n else ROOF['S'] if s else ROOF['W'] if wv else ROOF['E'] if e else ROOF['interior']

def shade(img):
    """The darkest and lightest opaque colours in an image region (for painting windows in the wall's own tones)."""
    px = [p for p in img.convert('RGBA').get_flattened_data() if p[3] > 200] if hasattr(img, 'get_flattened_data') else [p for p in img.getdata() if p[3] > 200]
    px.sort(key=lambda p: p[0] + p[1] + p[2])
    return px[len(px) // 12][:3], px[-len(px) // 8][:3]

def window(dr, img, cx, top, style):
    if style == 'none': return      # the kit's wall carries its own windows
    dark, light = shade(img.crop((cx - 30, top, cx + 30, top + 60)))
    if style == 'arch':
        x0, x1, y0, y1 = cx - 9, cx + 9, top, top + 30
        dr.rectangle([x0 - 2, y0 + 6, x1 + 2, y1 + 2], fill=dark + (255,))
        dr.pieslice([x0 - 2, y0 - 2, x1 + 2, y0 + 16], 180, 360, fill=dark + (255,))
        dr.rectangle([x0, y0 + 7, x1, y1], fill=(232, 184, 96, 255))
        dr.pieslice([x0, y0, x1, y0 + 14], 180, 360, fill=(232, 184, 96, 255))
        dr.line([cx, y0 + 2, cx, y1], fill=dark + (255,), width=2)
        dr.line([x0, y0 + 16, x1, y0 + 16], fill=dark + (255,), width=2)
        dr.rectangle([x0 - 3, y1 + 1, x1 + 3, y1 + 3], fill=light + (255,))
    elif style == 'casement':   # glazed, four panes in a timber frame, lintel and sill in the wall's light tone
        x0, x1, y0, y1 = cx - 11, cx + 11, top - 2, top + 28
        dr.rectangle([x0 - 3, y0 - 4, x1 + 3, y0 - 1], fill=light + (255,))
        dr.rectangle([x0 - 1, y0, x1 + 1, y1], fill=(58, 40, 26, 255))
        dr.rectangle([x0 + 2, y0 + 3, x1 - 2, y1 - 3], fill=(44, 58, 70, 255))
        for gx, gy in ((x0 + 3, y0 + 4), (cx + 2, y0 + 4)):
            dr.line([gx, gy + 6, gx + 4, gy], fill=(128, 156, 170, 255), width=2)
        dr.line([cx, y0 + 2, cx, y1 - 2], fill=(58, 40, 26, 255), width=2)
        dr.line([x0 + 2, (y0 + y1) // 2, x1 - 2, (y0 + y1) // 2], fill=(58, 40, 26, 255), width=2)
        dr.rectangle([x0 - 4, y1 + 1, x1 + 4, y1 + 4], fill=light + (255,))
        dr.line([x0 - 4, y1 + 5, x1 + 4, y1 + 5], fill=dark + (255,))
    else:   # a slit, dark, under a pale lintel
        dr.rectangle([cx - 7, top - 3, cx + 7, top], fill=light + (255,))
        dr.rectangle([cx - 4, top + 1, cx + 4, top + 30], fill=(22, 20, 18, 255))
        dr.rectangle([cx - 4, top + 1, cx + 4, top + 4], fill=(10, 9, 8, 255))
        dr.rectangle([cx - 6, top + 31, cx + 6, top + 33], fill=light + (255,))

def shutters(dr, cx, top, style):
    """Timber shutters folded back beside a window (odd variants)."""
    half, h = (13, 32) if style == 'arch' else (8, 32)
    for sx in (cx - half - 8, cx + half + 1):
        dr.rectangle([sx, top + 1, sx + 6, top + h], fill=(74, 50, 32, 255))
        dr.rectangle([sx + 1, top + 2, sx + 5, top + h - 1], fill=(104, 72, 44, 255))
        dr.line([sx + 1, top + h // 2, sx + 5, top + h // 2], fill=(64, 42, 26, 255))

def flowerbox(dr, cx, y):
    """A planter under the sill, flowers in it (variant 2)."""
    dr.rectangle([cx - 14, y + 6, cx + 14, y + 12], fill=(92, 62, 38, 255))
    dr.line([cx - 14, y + 12, cx + 14, y + 12], fill=(60, 40, 24, 255))
    for i, c in enumerate([(70, 120, 50), (196, 70, 64), (70, 120, 50), (232, 196, 90), (70, 120, 50), (196, 70, 64), (70, 120, 50)]):
        x = cx - 12 + i * 4
        dr.rectangle([x, y + 2 + (i % 2), x + 3, y + 6], fill=c + (255,))

def darken(img, x0, x1, y0, y1, k0, k1):
    """Multiply the opaque pixels of rows y0..y1 by a factor running k0 to k1."""
    px = img.load()
    for y in range(max(0, y0), min(img.height, y1)):
        k = k0 + (k1 - k0) * (y - y0) / max(1, y1 - y0 - 1)
        for x in range(max(0, x0), min(img.width, x1)):
            r, g, b, a = px[x, y]
            if a: px[x, y] = (int(r * k), int(g * k), int(b * k), a)

# A variant's roof: darker or lighter, warmer or cooler (variant 0 is the kit's own).
TONES = [(1.0, 0), (0.86, 6), (1.1, -6), (0.94, -10)]

def tone(img, k, warm):
    r, g, b, a = img.split()
    f = lambda ch, add: ch.point(lambda v: max(0, min(255, int(v * k + add))))
    return Image.merge('RGBA', (f(r, warm), f(g, 0), f(b, -warm), a))

def walls(kit, w, d, cols, door, out, at):
    for y in range(d):
        for x in range(w):
            m = mask(x, y, w, d)
            if not m: continue
            if y == d - 1 and x in cols and 'E' not in m and 'W' not in m:
                # One square deep: no back wall there, or its face would fill the doorway (the roof hides the gap).
                p = door_single(kit) if door == 'single' else piece(kit, DOOR_A if x == cols[0] else DOOR_B)
            else: p = piece(kit, WALL[m])
            out.alpha_composite(p, at(x, y))

def taller(out, plain, fb, extra):
    """The front wall `extra` px taller (ART-IMPROVEMENT.md C3): a band of plain face (no door) let in just above the
    doorway, so the door keeps its height and everything above rises."""
    cut = fb - 96
    new = Image.new('RGBA', (out.width, out.height + extra))
    new.paste(out.crop((0, 0, out.width, cut)), (0, 0))
    band = plain.crop((0, fb - 96, out.width, fb - 32))
    for y in range(0, extra, band.height): new.paste(band.crop((0, 0, out.width, min(band.height, extra - y))), (0, cut + y))
    new.paste(out.crop((0, cut, out.width, out.height)), (0, cut + extra))
    return new

def building(kit, w, d, door, variant=0, storeys=1):
    W, H = w * CELL + 2 * MX, d * CELL + MY + 8
    out = Image.new('RGBA', (W, H))
    at = lambda x, y, lift=0: (MX + x * CELL - FX, MY + y * CELL - FY - lift)
    cols = [] if door == 'none' else [w // 2 - 1, w // 2] if door == 'double' else [w // 2]
    walls(kit, w, d, cols, door, out, at)
    # The doorway: a closed door (DOORS, ART-IMPROVEMENT.md C7) fitted to the opening; else dark inside.
    fb = MY + d * CELL
    if cols:
        x0, x1 = MX + cols[0] * CELL, MX + (cols[-1] + 1) * CELL
        hole = Image.new('L', out.size)
        for yy in range(fb - 96, fb):
            for xx in range(x0, x1):
                if out.getpixel((xx, yy))[3] < 255: hole.putpixel((xx, yy), 255)
        bb = hole.getbbox()
        if bb and len(cols) == 1 and bb[2] - bb[0] < SINGLE:
            # The kit's single doorway is 28 px, under half a figure (the user, 2026-12-12): widened to SINGLE,
            # centred, a dark jamb round it.
            cx = (bb[0] + bb[2]) // 2
            bb = (cx - SINGLE // 2, bb[1], cx + SINGLE // 2, bb[3])
            ImageDraw.Draw(out).rectangle([bb[0] - 3, bb[1] - 3, bb[2] + 2, bb[3] - 1], fill=JAMB)
            hole = Image.new('L', out.size); ImageDraw.Draw(hole).rectangle([bb[0], bb[1], bb[2] - 1, bb[3] - 1], fill=255)
        art = os.path.join(DOORS, 'double.png' if len(cols) == 2 else 'single.png')
        if bb and os.path.exists(art):
            dimg = Image.open(art).convert('RGBA'); dimg = dimg.crop(dimg.getbbox())
            dimg = dimg.resize((bb[2] - bb[0], bb[3] - bb[1]), Image.NEAREST)
            back = Image.new('RGBA', out.size, (20, 16, 12, 255)); back.alpha_composite(dimg, bb[:2])
            out.paste(back, (0, 0), hole)
        else:
            for yy in range(fb - 96, fb):
                for xx in range(x0, x1):
                    if hole.getpixel((xx, yy)):
                        t = (yy - (fb - 96)) / 96
                        out.putpixel((xx, yy), (int(20 + 26 * t * t), int(16 + 18 * t * t), int(12 + 12 * t * t), 255))
    # Storeys (C3): one storey is the kit's wall, two squares; each more adds a square of face.
    extra = (storeys - 1) * CELL
    if extra:
        plain = Image.new('RGBA', (W, H)); walls(kit, w, d, [], 'none', plain, at)
        out = taller(out, plain, fb, extra); fb += extra
    # Windows (the user, 2026-12-12: slits read as black holes): glazed casements, but the kit's arches stand, and a
    # doorless tower keeps arrow slits. `none` in the kit means only that its pieces carry none.
    style = kit.get('windows', 'slit')
    style = 'arch' if style == 'arch' else 'slit' if door == 'none' and w <= 2 else 'casement'
    dr = ImageDraw.Draw(out)
    for x in range(w):
        if x in cols or (w >= 4 and x in (0, w - 1) and door == 'none'): continue
        # Fronts four or more wide: two windows in three squares (ART-IMPROVEMENT.md C6: one a square read as a
        # grate), the gap moving with the variant; narrower: a window each side of the door (2026-12-12).
        if w >= 4 and (x + variant) % 3 == 2: continue
        cx, top = MX + x * CELL + CELL // 2, fb - CELL * 2 + 30
        window(dr, out, cx, top, style)
        if variant % 4 in (1, 3) and style != 'slit': shutters(dr, cx, top, style)
        elif variant % 4 == 2 and style != 'slit': flowerbox(dr, cx, top + 30)
    # Weight at the foot and under the eaves (2026-12-12): the front face darkens over its last few pixels where it
    # meets the ground, and under the roof's edge, so a building sits on the street and its roof overhangs.
    eave = MY + d * CELL - LIFT
    darken(out, MX, MX + w * CELL, fb - 7, fb, 0.9, 0.55)
    darken(out, MX, MX + w * CELL, eave, eave + 12, 0.55, 1.0)
    roof = Image.new('RGBA', out.size)
    for y in range(d):
        for x in range(w):
            roof.alpha_composite(piece(dict(kit, dir=kit.get("roof", kit["dir"])), roof_piece(x, y, w, d)), at(x, y, LIFT))
    # Storeys (C3): the roof squashed to d - storeys + 1 rows on the face's top, so the picture keeps its d + 2 rows;
    # the back walls above it cleared.
    if extra:
        rd = d - (storeys - 1)
        if rd < 1: sys.exit(f'storeys {storeys} > depth {d}: no room for a roof')
        bb = roof.getbbox(); base = MY + d * CELL - LIFT          # the roof's eave line on the face's top
        r = roof.crop((0, bb[1], roof.width, base + (bb[3] - base if bb[3] > base else 0)))
        h0 = base - bb[1]; h1 = max(1, round(h0 * rd / d))
        top = r.crop((0, 0, r.width, h0)).resize((r.width, h1), Image.NEAREST)
        roof = Image.new('RGBA', out.size); roof.alpha_composite(top, (0, base - h1))
        if r.height > h0: roof.alpha_composite(r.crop((0, h0, r.width, r.height)), (0, base))
        out.paste(Image.new('RGBA', (out.width, base - h1)), (0, 0))
    if variant: roof = tone(roof, *TONES[variant % len(TONES)])
    out.alpha_composite(roof)
    # Its shadow on the street at its foot.
    sh = Image.new('RGBA', out.size); sd = ImageDraw.Draw(sh)
    for i in range(7): sd.line([MX + 2, fb + i, MX + w * CELL - 3, fb + i], fill=(0, 0, 0, int(70 * (1 - i / 7))))
    sh.alpha_composite(out)
    return sh, MX, fb    # the footprint's left edge and bottom on this picture

def wall(kit, which):
    """A slice of city wall: a run three squares long drawn whole, then one square of it cut out."""
    run = 3
    W, H = run * CELL + 2 * MX, CELL + MY + 8
    out = Image.new('RGBA', (W, H))
    at = lambda x, lift=0: (MX + x * CELL - FX, MY - FY - lift)
    top = piece(kit, FLOOR).crop((FX, FY, FX + CELL, FY + CELL))
    if which.startswith('wall_h'):
        for x in range(run):
            out.alpha_composite(piece(kit, {0: 11, run - 1: 10}.get(x, 3)), at(x))
        for x in range(run):
            out.alpha_composite(top, (MX + x * CELL, MY - LIFT))
        dr = ImageDraw.Draw(out)
        dr.line([MX, MY - LIFT, MX + run * CELL - 1, MY - LIFT], fill=(30, 34, 30, 255), width=3)
        dr.line([MX, MY - LIFT, MX, MY - LIFT + CELL], fill=(30, 34, 30, 255), width=3)
        dr.line([MX + run * CELL - 1, MY - LIFT, MX + run * CELL - 1, MY - LIFT + CELL], fill=(30, 34, 30, 255), width=3)
        i = {'wall_h_l': 0, 'wall_h_m': 1, 'wall_h_r': 2}[which]
        img = out.crop((MX + i * CELL, MY - LIFT, MX + (i + 1) * CELL, MY + CELL))
        return img, 0, 3 * CELL
    img = top.copy()
    dr = ImageDraw.Draw(img)
    dr.line([0, 0, 0, CELL - 1], fill=(30, 34, 30, 255), width=3)
    dr.line([CELL - 1, 0, CELL - 1, CELL - 1], fill=(30, 34, 30, 255), width=3)
    if which == 'wall_v_n': dr.line([0, 0, CELL - 1, 0], fill=(30, 34, 30, 255), width=3)
    return img, 0, CELL

wallsets = {}
def grounded(pic):
    """The picture with a soft shadow on the ground at its foot."""
    out = Image.new('RGBA', (pic.width, pic.height + 7)); a = pic.load(); o = out.load()
    for x in range(pic.width):
        if a[x, pic.height - 1][3]:
            for i in range(7): o[x, pic.height + i] = (0, 0, 0, int(80 * (1 - i / 7)))
    out.alpha_composite(pic); return out

def main(spec_path):
    S = json.load(open(spec_path))
    art, kits = S['art'], S['kits']
    os.makedirs(art, exist_ok=True)
    props = []
    for name, sp in sorted(S['sprites'].items()):
        kit = kits[sp['kit']]
        if 'picture' in sp:                    # a whole building from one picture (tools/housepic.py), its door over the door's square
            pic, dc = housepic.picture(S['pictures'][sp['picture']], S['doors'])
            left, bottom = dc - sp['w'] * CELL // 2, pic.height; img = grounded(pic); box = (0, 0, img.width, img.height)
        elif 'wall' in sp or sp.get('of') in ('tower', 'keep'):
            if 'wallset' in kit:               # cut from a PixelLab set of the wall (tools/wallcut.py)
                ws = wallsets.setdefault(kit['wallset'], None) or wallsets.__setitem__(kit['wallset'], wallcut.Set(kit['wallset'])) or wallsets[kit['wallset']]
                door = Image.open(os.path.join(DOORS, 'double.png')).convert('RGBA')
                pic = ws.keep(sp['w'], 192, door.crop(door.getbbox())) if sp.get('of') == 'keep' else ws.piece('wall_tower' if sp.get('of') else sp['wall'])
                left, bottom = 0, pic.height; img = pic if sp.get('wall', '').startswith('wall_v') else grounded(pic)
            else: img, left, bottom = wall(kit, sp['wall'])
            box = (0, 0, img.width, img.height)
        else:
            img, left, bottom = building(kit, sp['w'], sp['d'], sp.get('door', 'single'), sp.get('variant', 0), sp.get('storeys', 1))
            box = img.getbbox()
        img = img.crop(box)
        img.save(os.path.join(art, name + '.png'))
        # Laid from the bottom-left square's top-left corner, in the art's pixels (mapview: an offset prop's top is
        # 4 px above its square's at dy 0).
        dx = box[0] - left
        dy = box[1] - (bottom - CELL) + 4
        props.append(f'    {name}: [{S.get("propdir", "")}{name}.png, 0, 0, {img.width}, {img.height}, {dx}, {dy}]')
    # The grounds: the kits' floors.
    floors = {'paving.png': 'saurian_house', 'planks.png': 'elven', 'stone.png': 'saurian_civic'}
    for f, k in floors.items():
        if k in kits: piece(kits[k], FLOOR).crop((FX, FY, FX + CELL, FY + CELL)).save(os.path.join(art, f))
    ts = 'data/tilesets.yaml'
    text = open(ts).read()
    begin, end = f'    # >>> tools/buildings.py {S["town"]}\n', '    # <<< tools/buildings.py\n'
    if begin not in text: sys.exit(f'{ts}: no "{begin.strip()}" line in the {S["tileset"]} tileset\'s props')
    a = text.index(begin) + len(begin); b = text.index(end, a)
    open(ts, 'w').write(text[:a] + '\n'.join(props) + '\n' + text[b:])
    print(f'{S["town"]}: {len(props)} pictures in {art}, props written to {ts}')

if __name__ == '__main__':
    main(sys.argv[1])
