# Test shore (ART-IMPROVEMENT.md S3, QA 1): a wang sheet (PixelLab 16 order, as art/worldtiles/w1/ov/) drawn as a
# 12x12-square blob map of its upper ground on its lower, three panels: alone, beside a dark third ground, beside a
# light one (flat fill tiles, the right four columns). Look for a dark outline, a ditch, a visible 64 repeat.
#   ~/.venvs/worldsim/bin/python tools/testshore.py SHEET [OUT] [--dark=TILE] [--light=TILE] [--seed=N] [--scale=2]
# OUT default: assets/wip/artpass/testshore/<sheet name>.png
import sys, os, random
from PIL import Image
PIXELLAB16 = 'UULU ULUL LULL UULL LUUL ULLL LLLL LLLU ULUU LLUU LLUL LULU UUUU UUUL ULLU LUUU'.split()
pos = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
sheet = Image.open(pos[0]).convert('RGBA')
out = pos[1] if len(pos) > 1 else f'assets/wip/artpass/testshore/{os.path.splitext(os.path.basename(pos[0]))[0]}.png'
tiles = {k: sheet.crop(((i % 4) * 64, (i // 4) * 64, (i % 4) * 64 + 64, (i // 4) * 64 + 64)) for i, k in enumerate(PIXELLAB16)}
Tile = 64; N = 12
def fill(path):   # a sheet's all-upper tile (PixelLab order index 12), or the image itself if it is one tile
    im = Image.open(path).convert('RGBA')
    return im if im.size == (64, 64) else im.crop((0, 192, 64, 256))
dark = fill(opt.get('dark', 'art/worldtiles/w1/ov/swampwater-water.png'))   # peat-dark swamp water
light = fill(opt.get('light', 'art/worldtiles/w1/ov/snow-grass.png'))        # pale snow
rnd = random.Random(int(opt.get('seed', 3)))
# Corner grid (N+1)^2: two overlapping blobs plus a thin arm and a 1-corner speck, so every wang case shows.
c = [[0] * (N + 1) for _ in range(N + 1)]
for cx, cy, r in ((4, 4, 3.2), (8, 7, 2.6), (3, 9, 1.4)):
    for y in range(N + 1):
        for x in range(N + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r * (0.8 + 0.4 * rnd.random()): c[y][x] = 1
for x in range(6, 11): c[2][x] = 1
c[10][10] = 1
def panel(third):
    p = Image.new('RGBA', (N * Tile, N * Tile))
    for y in range(N):
        for x in range(N):
            if third and x >= N - 4: p.paste(third, (x * Tile, y * Tile)); continue
            k = ''.join('U' if v else 'L' for v in (c[y][x], c[y][x + 1], c[y + 1][x], c[y + 1][x + 1]))
            p.paste(tiles[k], (x * Tile, y * Tile))
    return p
o = Image.new('RGBA', (3 * N * Tile + 2 * 16, N * Tile), (20, 20, 20, 255))
for i, t in enumerate((None, dark, light)): o.paste(panel(t), (i * (N * Tile + 16), 0))
s = int(opt.get('scale', 1))
if s > 1: o = o.resize((o.width * s, o.height * s), Image.NEAREST)
os.makedirs(os.path.dirname(out) or '.', exist_ok=True); o.convert('RGB').save(out); print(out)
