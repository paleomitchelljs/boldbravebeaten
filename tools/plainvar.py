# Plain variants for a ground (ART-IMPROVEMENT.md S2): new interiors for a sheet's all-upper tile, kept seamless by
# keeping the base tile's outer RING px and dithering FEATHER px into the new interior. Appended to the sheet (and its
# -cut sheet) as a fifth row of all-upper tiles; prints the `corners` line for data/tilesets.yaml (the tiler's
# `variants`, picked by position at the sheet's `vary` share).
#   ~/.venvs/worldsim/bin/python tools/plainvar.py SHEET CAND.png[:i] ... [--ring=8] [--feather=4] [--preview=OUT]
# SHEET: a PixelLab-16 sheet (art/worldtiles/w1/ov/X.png); re-run replaces its variant row. CAND: a 64-px tile, or a
# get_tiles_pro sheet with :i picking cell i (row-major, 64-px cells). At most 4 variants.
import sys, os
from PIL import Image
PIXELLAB16 = 'UULU ULUL LULL UULL LUUL ULLL LLLL LLLU ULUU LLUU LLUL LULU UUUU UUUL ULLU LUUU'.split()
pos = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
ring, feather = int(opt.get('ring', 8)), int(opt.get('feather', 4))
path = pos[0]; cut = path[:-4] + '-cut.png'
sheet = Image.open(path).convert('RGBA').crop((0, 0, 256, 256))
base = sheet.crop((0, 192, 64, 256))   # UUUU, index 12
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
vs = [Image.composite(cand(c), base, mask) for c in pos[1:5]]
def extend(im):
    o = Image.new('RGBA', (256, 320)); o.paste(im.crop((0, 0, 256, 256)), (0, 0))
    for i, v in enumerate(vs): o.paste(v, (i * 64, 256))
    return o
extend(sheet).save(path)
if os.path.exists(cut): extend(Image.open(cut).convert('RGBA')).save(cut)
if 'preview' in opt:   # base | variants, each as a 3x3 of itself and the base around it
    p = Image.new('RGBA', ((len(vs) + 1) * 3 * 64 + len(vs) * 8, 192), (20, 20, 20, 255))
    for k, t in enumerate([base] + vs):
        for j in range(9): p.paste(t if j == 4 else base, (k * (192 + 8) + (j % 3) * 64, (j // 3) * 64))
    p.resize((p.width * 2, p.height * 2), Image.NEAREST).convert('RGB').save(opt['preview'])
print('corners: [' + ', '.join(PIXELLAB16 + ['UUUU'] * len(vs)) + ']')
