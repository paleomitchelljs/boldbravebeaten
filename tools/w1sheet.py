# A raw PixelLab top-down sheet -> the `w1` look, beside its -cut sheet.
#   ~/.venvs/worldsim/bin/python tools/w1sheet.py assets/wip/pass2/sheets/NAME.png art/worldtiles/w1/plain/NAME.png
# Reads NAME.meta.json for its base tile ids and corners. A pixel equal to its own sheet's all-lower (all-upper) tile at
# that place is that chained ground's: it becomes the w1 tile's pixel there (assets/world/w1-grounds.json; w1's grounds
# are the raw grounds graded with their motifs taken out, so the swap is exact). Every other pixel is graded as
# tools/grade.py does (toned first, as savanna is, when that ground is toned, or all of them with --tone: a new
# ground too bright beside w1's muted ones; --mute: saturation x0.6, no hue shift, for sand and stone). Layout is kept; 25-tile sets cut as cliffs.
import sys, os, json, colorsys
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
from cutsheet import cut
def grade(c, lo=75, hi=155, hue=100, pull=0.3, sat=0.75, val=0.94):
    r, g, b = c; h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); hd = h * 360
    if lo <= hd <= hi and s > 0.25:
        w = min(1, (hd - lo) / 10, (hi - hd) / 10, (s - 0.25) / 0.1); h2 = (hd + (hue - hd) * pull * w) / 360
        return tuple(round(x * 255) for x in colorsys.hsv_to_rgb(h2, s * (1 - (1 - sat) * w), v * (1 - (1 - val) * w)))
    return c
def tone(c):
    h, s, v = colorsys.rgb_to_hsv(*[x / 255 for x in c]); return tuple(round(x * 255) for x in colorsys.hsv_to_rgb((h + 0.03) % 1, s * 0.8, v * 0.86))
ROOT = os.path.join(os.path.dirname(__file__), '..')
GROUNDS = json.load(open(os.path.join(ROOT, 'assets/world/w1-grounds.json')))
def mute(c):
    h, s, v = colorsys.rgb_to_hsv(*[x / 255 for x in c]); return tuple(round(x * 255) for x in colorsys.hsv_to_rgb(h, s * 0.6, v * 0.97))
def convert(src, out, cell=64, tone_all=False, muted=False):
    meta = json.load(open(src[:-4] + '.meta.json'))
    im = Image.open(src).convert('RGBA'); px = im.load()
    base, w1 = {}, {}
    for side in ('lower', 'upper'):
        for t in meta['tileset_data']['tiles']:
            if all(v == side for v in t['corners'].values()):
                b = t['bounding_box']; base[side] = im.crop((b['x'], b['y'], b['x'] + cell, b['y'] + cell)).load(); break
        g = GROUNDS.get(meta['base_tile_ids'].get(side) or '')
        if g:
            f, x, y = g['tile']; w1[side] = (Image.open(os.path.join(ROOT, 'art/worldtiles/w1', f)).convert('RGBA').crop((x, y, x + cell, y + cell)).load(), g.get('tone'))
    toned = any(t for _, t in w1.values())
    o = Image.new('RGBA', im.size); op = o.load(); swapped = 0
    for y in range(im.height):
        for x in range(im.width):
            c = px[x, y]
            if not c[3]: continue
            lx, ly = x % cell, y % cell
            for side in ('lower', 'upper'):
                if side in w1 and side in base and c == base[side][lx, ly]: op[x, y] = w1[side][0][lx, ly]; swapped += 1; break
            else:
                rgb = mute(c[:3]) if muted else c[:3]
                op[x, y] = grade(tone(rgb) if tone_all or (toned and colorsys.rgb_to_hsv(*[v / 255 for v in rgb])[0] * 360 < 75) else rgb) + (c[3],)
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    o.save(out, optimize=True)
    n = len(meta['tileset_data']['tiles'])
    print(f'{out}: {swapped * 100 // (im.width * im.height)}% swapped to w1 grounds ({", ".join(w1) or "none"}), {n} tiles')
    cut(out, cliff=1 if n == 25 else 0)
    # Graded already: listed in the tileset's graded.json so tools/grade.py leaves both sheets alone.
    import hashlib
    d = os.path.dirname(out); top = d if os.path.exists(os.path.join(d, 'graded.json')) else os.path.dirname(d)
    gp = os.path.join(top, 'graded.json')
    if os.path.exists(gp):
        log = json.load(open(gp))
        for f in (out, out[:-4] + '-cut.png'): log[os.path.relpath(f, top)] = hashlib.sha1(open(f, 'rb').read()).hexdigest()
        json.dump(log, open(gp, 'w'), indent=1, sort_keys=True)
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    convert(a[0], a[1], tone_all='--tone' in sys.argv, muted='--mute' in sys.argv)
