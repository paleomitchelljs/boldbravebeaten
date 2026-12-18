# EQ dungeons (docs/world/EQ-DUNGEONS.md): PixelLab sheets and objects here -> art/worldtiles/eq/.
#   ~/.venvs/worldsim/bin/python assets/wip/eqdungeons/build.py
# Per zone Z (guk, vek, kae, mist):
#   Z-wall.png   the wall cliff set, its lower ground transparent (a wall stands on floor or water); tops toned (TOP).
#   Z-floor.png  the floor corner set over its lower ground (water, earth, moss), as drawn; Z-low.png its plain lower
#                tile, Z-up.png its plain upper tile; Z-shallows.png the lower tile lightened (wading water).
#   Z-props.png  the zone's objects (objects/Z_*.png), muted, cropped, in a row; prints the tileset lines.
import colorsys, glob, json, os
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); OUT = 'art/worldtiles/eq/'
os.makedirs(OUT, exist_ok=True)
# wall tops: (value, saturation, hue shift to) - Guk's came out flat tan: darkened to dark cobble brown
TOP = {'ice': (0.85, 0.8), 'icefort': (0.6, 0.6), 'caz': (0.55, 0.7), 'guk': (0.2, 0.7), 'vek': (0.6, 0.6), 'kae': (0.62, 0.7), 'mist': (0.72, 0.7)}
MUTE = {'ice': (0.62, 0.95), 'guk': (0.62, 0.9), 'vek': (0.55, 0.85), 'kae': (0.6, 0.88), 'mist': (0.6, 0.88), 'caz': (0.68, 0.9),
        'sol': (0.75, 0.9)}
FLOOR = {'ice': 'ice_floor', 'caz': 'caz_water', 'guk': 'guk_water', 'vek': 'vek_water', 'kae': 'kae_floor', 'mist': 'mist_floor'}
SAT_ONE = {'door_icegate': 0.5, 'guk_lilypads': 0.5, 'guk_mushrooms': 0.55, 'vek_lamppole': 0.6}

def wall(z):
    im = Image.open(f'{D}/sheets/{z}_wall.png').convert('RGBA'); px = im.load(); v, s = TOP[z]
    for t in json.load(open(f'{D}/sheets/{z}_wall.meta.json'))['tileset_data']['tiles']:
        b, p = t['bounding_box'], t['pattern_4x4']
        nw, ne, sw, se = p['row_1'][1], p['row_1'][2], p['row_2'][1], p['row_2'][2]
        lower = [nw == 0, ne == 0, sw == 0 and nw != 2, se == 0 and ne != 2]
        top = [nw == 1, ne == 1, sw in (1, 2), se in (1, 2)]
        for q in range(4):
            x0, y0 = b['x'] + (q % 2) * 32, b['y'] + (q // 2) * 32
            for y in range(y0, y0 + 32):
                for x in range(x0, x0 + 32):
                    if lower[q]: px[x, y] = (0, 0, 0, 0)
                    elif top[q]:
                        r, g, bl, a = px[x, y]; m = (r + g + bl) / 3
                        r, g, bl = (m + (c - m) * s for c in (r, g, bl))
                        px[x, y] = (round(r * v), round(g * v), round(bl * v), a)
    im.save(f'{OUT}{z}-wall.png')

def floor(z):
    im = Image.open(f'{D}/sheets/{FLOOR[z]}.png').convert('RGBA')
    if z == 'kae':   # the marble came out near white: down to a dusty pale green
        px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = px[x, y]
                if r + g + b > 420: px[x, y] = (round(r * .72), round(g * .76), round(b * .7), a)
    im.save(f'{OUT}{z}-floor.png')
    meta = json.load(open(f'{D}/sheets/{FLOOR[z]}.meta.json'))['tileset_data']['tiles']
    def plain(kind):
        t = next(t for t in meta if all(t['corners'][c] == kind for c in ('NW', 'NE', 'SW', 'SE')))
        b = t['bounding_box']; return im.crop((b['x'], b['y'], b['x'] + 64, b['y'] + 64))
    lo, up = plain('lower'), plain('upper'); lo.save(f'{OUT}{z}-low.png'); up.save(f'{OUT}{z}-up.png')
    sh = lo.copy(); sp = sh.load()
    for y in range(64):
        for x in range(64):
            r, g, b, a = sp[x, y]; sp[x, y] = (min(255, round(r * 1.3 + 12)), min(255, round(g * 1.3 + 14)), min(255, round(b * 1.25 + 10)), a)
    sh.save(f'{OUT}{z}-shallows.png')

def props(z):
    pre = {'kae': 'kae', 'caz': 'caz', 'sol': 'sol'}.get(z, z)
    fs = sorted(glob.glob(f'{D}/objects/{pre}_*.png')); ims = []
    for f in fs:
        n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA'); bb = im.getbbox()
        if not bb: continue
        im = im.crop(bb); px = im.load(); s, v = MUTE[z]; s = SAT_ONE.get(n, s)
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = px[x, y]
                if not a: continue
                h, sa, va = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                r, g, b = colorsys.hsv_to_rgb(h, sa * s, va * v)
                px[x, y] = (round(r * 255), round(g * 255), round(b * 255), a)
        ims.append((n, im))
    if not ims: return
    W = sum(im.width + 4 for _, im in ims); H = max(im.height for _, im in ims)
    sheet = Image.new('RGBA', (W, H)); x = 0; lines = []
    for n, im in ims:
        sheet.paste(im, (x, 0)); lines.append(f'    {n}: [{z}-props.png, {x}, 0, {im.width}, {im.height}]'); x += im.width + 4
    sheet.save(f'{OUT}{z}-props.png'); open(f'{D}/{z}-props.txt', 'w').write('\n'.join(lines) + '\n')

for z in ('guk', 'vek', 'kae', 'mist', 'caz', 'ice', 'icefort'):
    if os.path.exists(f'{D}/sheets/{z}_wall.png'): wall(z)
    if z in FLOOR and os.path.exists(f'{D}/sheets/{FLOOR[z]}.png'): floor(z)
for z in ('guk', 'vek', 'kae', 'mist', 'caz', 'sol', 'ice'): props(z)
print('ok')

# the cliff lists (data/tilesets.yaml `cliff`) from each wall's metadata
for z in ('guk', 'vek', 'kae', 'mist', 'caz', 'ice', 'icefort'):
    f = f'{D}/sheets/{z}_wall.meta.json'
    if not os.path.exists(f): continue
    out = []
    for t in json.load(open(f))['tileset_data']['tiles']:
        b, p = t['bounding_box'], t['pattern_4x4']
        pat = ''.join('.' if v == 255 else str(v) for k in ('row_0', 'row_1', 'row_2', 'row_3') for v in p[k])
        out.append(f'        - [{b["x"] // 64}, {b["y"] // 64}, "{pat}"]')
    open(f'{D}/{z}-cliff.txt', 'w').write('\n'.join(out) + '\n')
