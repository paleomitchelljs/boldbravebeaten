# EQ layout map -> game map rows (docs/world/EQ-DUNGEONS.md). Traces a synopsis top-down layout (magenta = rock).
#   ~/.venvs/worldsim/bin/python tools/eqtrace.py ZONE --crop=x0,y0,x1,y1 --cols=N [--grow=1] [--water=~] [--flip=h]
#     [--keep=x,y] [--min=6] [--scale=2] [--preview=out.png]
# ZONE: synopsis folder (guktop, kunark/kaesora, ...). crop in image pixels (default the whole image). Each cell is
# the majority of its pixels: rock (magenta), lava (red-orange: `$`), water (green or teal well above the floor: the
# --water letter, '' to keep it floor), floor ('.'). --grow widens walkable ground into rock by N cells (EQ tunnels are
# one cell at game scale). Components smaller than --min cells are filled; --keep x,y keeps only what joins that cell.
# Prints the rows (wall '#'); paste into a place's map, then add legend letters (tools/eqplace.py).
import os, sys
from collections import deque
from PIL import Image
SRC = os.path.expanduser('~/Dropbox/Personal/eq/zones/synopses')
opt = {a.split('=')[0][2:]: a.split('=', 1)[1] for a in sys.argv[2:] if a.startswith('--')}
z = sys.argv[1]
d = next((f'{SRC}/{e}/{z.split("/")[-1]}' for e in ('classic', 'kunark', 'velious')
          if os.path.isdir(f'{SRC}/{e}/{z.split("/")[-1]}')), None)
im = Image.open(f'{d}/img/layout_map.jpg').convert('RGB')
if 'crop' in opt: im = im.crop(tuple(int(v) for v in opt['crop'].split(',')))
if opt.get('flip') == 'h': im = im.transpose(Image.FLIP_LEFT_RIGHT)
cols = int(opt.get('cols', 80)); cw = im.width / cols; rows = max(1, round(im.height / cw))
wl = opt.get('water', '~'); px = im.load()

def kind(r, g, b):
    if r > 200 and b > 200 and g < 80: return ' '
    if r > 150 and g < 110 and b < 70 and r > g * 1.8: return '$'
    if wl and max(g, b) > 34 and (g > r * 1.3 or b > r * 1.3): return wl
    return '.'

grid = []
for j in range(rows):
    row = []
    for i in range(cols):
        cnt = {}
        x0, x1 = int(i * cw), max(int(i * cw) + 1, int((i + 1) * cw)); y0, y1 = int(j * cw), max(int(j * cw) + 1, int((j + 1) * cw))
        for y in range(y0, min(y1, im.height), 2):
            for x in range(x0, min(x1, im.width), 2):
                k = kind(*px[x, y]); cnt[k] = cnt.get(k, 0) + 1
        best = max(cnt, key=cnt.get) if cnt else ' '
        # a thin tunnel: any walkable share over a third counts
        if best == ' ':
            walk = sum(v for k, v in cnt.items() if k != ' ')
            if walk > sum(cnt.values()) / 3: best = max((k for k in cnt if k != ' '), key=cnt.get)
        row.append(best)
    grid.append(row)
H, W = len(grid), cols
for _ in range(int(opt.get('grow', 1))):
    g2 = [r[:] for r in grid]
    for y in range(H):
        for x in range(W):
            if grid[y][x] != ' ': continue
            nb = [grid[y + dy][x + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if 0 <= y + dy < H and 0 <= x + dx < W]
            if '.' in nb: g2[y][x] = '.'
    grid = g2
# components of walkable-or-water; drop small ones, or all but the one at --keep
seen = [[0] * W for _ in range(H)]; comps = []
for y in range(H):
    for x in range(W):
        if grid[y][x] == ' ' or seen[y][x]: continue
        q = deque([(x, y)]); seen[y][x] = 1; c = []
        while q:
            a, b = q.popleft(); c.append((a, b))
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                u, v = a + dx, b + dy
                if 0 <= u < W and 0 <= v < H and not seen[v][u] and grid[v][u] != ' ':
                    seen[v][u] = 1; q.append((u, v))
        comps.append(c)
keep = tuple(int(v) for v in opt['keep'].split(',')) if 'keep' in opt else None
for c in comps:
    if (keep and keep not in c) or len(c) < int(opt.get('min', 6)):
        for a, b in c: grid[b][a] = ' '
# --scale=K: each cell K x K (tunnels one cell wide at trace scale come out K wide)
k = int(opt.get('scale', 1))
grid = [[c for c in r for _ in range(k)] for r in grid for _ in range(k)]; W *= k; H *= k
# pad with a wall ring and print
out = ['#' * (W + 4)] * 2 + ['##' + ''.join('#' if k == ' ' else k for k in r) + '##' for r in grid] + ['#' * (W + 4)] * 2
print('\n'.join(out))
if 'preview' in opt:
    col = {'#': (20, 20, 20), '.': (150, 140, 120), '~': (40, 90, 70), '_': (60, 120, 110), '$': (220, 60, 20)}
    p = Image.new('RGB', (len(out[0]), len(out)))
    for y, r in enumerate(out):
        for x, k in enumerate(r): p.putpixel((x, y), col.get(k, (255, 0, 255)))
    p.resize((p.width * 6, p.height * 6), Image.NEAREST).save(opt['preview'])
