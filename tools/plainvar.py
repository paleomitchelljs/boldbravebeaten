# Plain variants for a ground (ART-IMPROVEMENT.md S2): new interiors for a sheet's all-upper tile, kept seamless by
# keeping the base tile's outer RING px and dithering FEATHER px into the new interior. Appended to the sheet (and its
# -cut sheet) as a fifth row of all-upper tiles; prints the `corners` line for data/tilesets.yaml (the tiler's
# `variants`, picked by position at the sheet's `vary` share).
#   ~/.venvs/worldsim/bin/python tools/plainvar.py SHEET CAND.png[:i] ... [--ring=8] [--feather=4] [--preview=OUT] [--dry] [--upper=N]
# --dry: write nothing but the preview (any number of candidates: base first, then each in a 3x3 of the base).
# SHEET: a PixelLab-16 sheet (art/worldtiles/w1/ov/X.png); re-run replaces its variant row. CAND: a 64-px tile, or a
# get_tiles_pro sheet with :i picking cell i (row-major, 64-px cells). At most 4 variants.
# Each candidate is first matched to the base tile: luminance ranks mapped onto the base's (histogram match), then
# every pixel to the nearest base colour (style mode does not keep the palette: pilot 2026-12-08). --nomatch skips.
import sys, os
from PIL import Image
PIXELLAB16 = 'UULU ULUL LULL UULL LUUL ULLL LLLL LLLU ULUU LLUU LLUL LULU UUUU UUUL ULLU LUUU'.split()
pos = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = dict((a[2:].split('=', 1) + [''])[:2] for a in sys.argv[1:] if a.startswith('--'))
ring, feather = int(opt.get('ring', 8)), int(opt.get('feather', 4))
path = pos[0]; cut = path[:-4] + '-cut.png'
sheet = Image.open(path).convert('RGBA').crop((0, 0, 256, 256))
ui = int(opt.get('upper', 12))   # the all-upper tile's index: 12 in PixelLab order; --upper=N for a sheet with `corners`
base = sheet.crop(((ui % 4) * 64, (ui // 4) * 64, (ui % 4) * 64 + 64, (ui // 4) * 64 + 64))
def cand(s):
    f, _, i = s.partition(':'); im = Image.open(f).convert('RGBA')
    if not i: return im.resize((64, 64), Image.NEAREST) if im.size != (64, 64) else im
    cols = im.width // 64; i = int(i)
    return im.crop(((i % cols) * 64, (i // cols) * 64, (i % cols) * 64 + 64, (i // cols) * 64 + 64))
# 0 = base, 255 = new. The feather is an ordered (Bayer 4x4) dither, not an alpha ramp: no off-palette mid colours.
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
mask = Image.new('L', (64, 64))
for y in range(64):
    for x in range(64):
        d = min(x, y, 63 - x, 63 - y); w = (d - ring + 1) / (feather + 1)
        mask.putpixel((x, y), 0 if d < ring else 255 if d >= ring + feather else 255 * ((BAYER[y % 4][x % 4] + 0.5) / 16 < w))
bpx = [p[:3] for p in base.get_flattened_data()]
pal = sorted(set(bpx))
lum = lambda c: 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
blum = sorted(bpx, key=lum)
def match(im):
    px = [p[:3] for p in im.get_flattened_data()]
    order = sorted(range(len(px)), key=lambda i: lum(px[i]))
    out = [None] * len(px)
    for r, i in enumerate(order):   # the pixel of this luminance rank in the base, nudged by the candidate's own hue
        t = blum[r * len(blum) // len(px)]; c = px[i]; m = lum(c) or 1
        want = tuple(0.7 * t[k] + 0.3 * c[k] * lum(t) / m for k in range(3))
        out[i] = min(pal, key=lambda q: sum((q[k] - want[k]) ** 2 for k in range(3))) + (255,)
    o = Image.new('RGBA', im.size); o.putdata(out); return o
vs = [Image.composite(cand(c) if 'nomatch' in opt else match(cand(c)), base, mask) for c in (pos[1:] if 'dry' in opt else pos[1:5])]
def extend(im):
    o = Image.new('RGBA', (256, 320)); o.paste(im.crop((0, 0, 256, 256)), (0, 0))
    for i, v in enumerate(vs): o.paste(v, (i * 64, 256))
    return o
if 'dry' not in opt:
    extend(sheet).save(path)
    if os.path.exists(cut): extend(Image.open(cut).convert('RGBA')).save(cut)
if 'preview' in opt:   # base | variants, each as a 3x3 of itself and the base around it
    n = len(vs) + 1; cols = min(n, 6); rows = (n + cols - 1) // cols
    p = Image.new('RGBA', (cols * 200, rows * 200), (20, 20, 20, 255))
    for k, t in enumerate([base] + vs):
        for j in range(9): p.paste(t if j == 4 else base, ((k % cols) * 200 + (j % 3) * 64, (k // cols) * 200 + (j // 3) * 64))
    p.resize((p.width * 2, p.height * 2), Image.NEAREST).convert('RGB').save(opt['preview'])
print('corners: [' + ', '.join((PIXELLAB16 if 'upper' not in opt else ['(the sheet\'s 16)']) + ['UUUU'] * len(vs)) + ']')
