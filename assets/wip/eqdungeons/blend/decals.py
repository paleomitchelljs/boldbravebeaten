# Door decals: each inpainted 192 x 192 crop minus its ground (only changed pixels kept), packed into
# art/worldtiles/w1/eq-door-decals.png; rewrites the w1 tileset's blend_* props (laid at an offset from the door
# square's top-left: one square left, 1.5 up; the sea cave 1 up). Water doors drop pixels that match the water, so
# the lake still moves round them.
#   ~/.venvs/worldsim/bin/python assets/wip/eqdungeons/blend/decals.py
import os
import numpy as np
from PIL import Image
B = os.path.dirname(os.path.abspath(__file__))
WATER = {'wellstair', 'seacave'}
TRIM = {'icehole': (62, 56, 166, 104)}   # the ice face only; the drift where the notch is already snow
names = [l.split()[0] for l in open(f'{B}/jobs.txt') if l.strip()]
tiles, lines = [], []
for i, n in enumerate(names):
    g = np.array(Image.open(f'{B}/{n}-ground.png').convert('RGB')).astype(int)
    o = np.array(Image.open(f'{B}/{n}-out.png').convert('RGB')).astype(int)
    m = np.array(Image.open(f'{B}/{n}-mask.png').convert('L')) > 127
    diff = np.abs(o - g).sum(2) > 18
    keep = diff & m
    if n in WATER:
        wpix = g[~m].reshape(-1, 3)
        wpix = wpix[(wpix[:, 2] > wpix[:, 0] + 10)]          # bluish: the water outside the mask
        pal = np.unique(wpix, axis=0)[:400]
        d = np.min(np.abs(o[:, :, None, :] - pal[None, None, :, :]).sum(3), axis=2)
        keep &= d > 22
    if n in TRIM:                     # only the structure's band, and where the ground under it is already that ground
        x0, y0, x1, y1 = TRIM[n]
        band = np.zeros(keep.shape, bool); band[y0:y1, x0:x1] = True
        snow = (g.min(2) > 200) & (g.max(2) - g.min(2) < 30)
        keep &= band | snow
    a = np.zeros(g.shape[:2], np.uint8); a[keep] = 255
    img = np.dstack([o.astype(np.uint8), a])
    tiles.append(Image.fromarray(img, 'RGBA'))
    sq = int(open(f'{B}/{n}-sqtop.txt').read())
    lines.append(f'    blend_{n}: [eq-door-decals.png, {i * 192}, 0, 192, 192, -64, -{sq}]')
sheet = Image.new('RGBA', (192 * len(tiles), 192))
for i, t in enumerate(tiles): sheet.paste(t, (i * 192, 0))
sheet.save('art/worldtiles/w1/eq-door-decals.png')
t = open('data/tilesets.yaml').read()
A = '    # EQ door decals (assets/wip/eqdungeons/blend/): inpainted into their ground\n'
if A in t:
    a = t.index(A) + len(A); e = a
    while t[e:].startswith('    blend_'): e = t.index('\n', e) + 1
    t = t[:a] + '\n'.join(lines) + '\n' + t[e:]
else:
    k = t.index('    # EQ dungeon doors')
    t = t[:k] + A + '\n'.join(lines) + '\n' + t[k:]
open('data/tilesets.yaml', 'w').write(t); print(len(lines), 'decals')
