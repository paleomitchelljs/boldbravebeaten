# Terrace edges (worldgen `tiers`): the granite cliff (ov/granite-cliff.png, -cut.png) with its bare-rock top swapped for
# a ground's fill, so a riser reads as the upper level's ground, a lip and a face. The top is the pixels equal to
# ov/rock-grass.png's all-upper tile (UUUU, cell 0,3) at their place, cleaned by a 5x5 majority.
#   ~/.venvs/worldsim/bin/python -I tools/terrace.py      writes art/worldtiles/w1/ov/terr-<name>.png and -cut.png
import os
from PIL import Image
D = 'art/worldtiles/w1/'
FILLS = {   # name: (sheet, cell) of the ground's fill tile
    'grass': ('ov/grass-water-tile.png', (0, 0)),
    'dry': ('ov/savanna-grass.png', (0, 3)),
    'dirt': ('ov/dreaddirt-grass.png', (0, 3)),
    'lava': ('ov/lavarock-grass.png', (0, 3)),
    'sand': ('ov/sand-water.png', (0, 3)),
    'snow': ('ov/snow-grass.png', (0, 3)),
    'floor': ('ov/grass-floor-tile.png', (0, 0)),
    'moss': ('ov/moss-floor.png', (0, 3)),
    'red': ('ov/badlands-savanna.png', (0, 3)),
}
gc = Image.open(D + 'ov/granite-cliff.png').convert('RGBA'); g = gc.load()
rock = Image.open(D + 'ov/rock-grass.png').convert('RGBA').crop((0, 192, 64, 256)).load()
W, H = gc.size
raw = [[g[x, y] == rock[x % 64, y % 64] for x in range(W)] for y in range(H)]
mask = [[False] * W for _ in range(H)]
for y in range(H):
    for x in range(W):
        n = t = 0
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                yy, xx = y + dy, x + dx
                if 0 <= yy < H and 0 <= xx < W: t += 1; n += raw[yy][xx]
        mask[y][x] = n * 2 > t
for name, (sheet, (cx, cy)) in FILLS.items():
    fill = Image.open(D + sheet).convert('RGBA').crop((cx * 64, cy * 64, cx * 64 + 64, cy * 64 + 64)).load()
    for src, suf in (('ov/granite-cliff.png', ''), ('ov/granite-cliff-cut.png', '-cut')):
        im = Image.open(D + src).convert('RGBA'); px = im.load()
        for y in range(H):
            for x in range(W):
                if mask[y][x] and px[x, y][3]: px[x, y] = fill[x % 64, y % 64]
        im.save(D + f'ov/terr-{name}{suf}.png')
    print('terr-' + name)
