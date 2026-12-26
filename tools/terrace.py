# Cliff sheets of the open world, one a ground (worldgen `tiers`, mountains, mesas, glaciers): each ground's own rock
# with that ground's fill on top and the foot cut away, so it stands on whatever lies below it.
#   python3 tools/terrace.py [name...]      (Pillow) writes art/worldtiles/w1/cliff/<name>.png; --preview OUT
# CLIFFS: name: (PixelLab sheet, its own top's fill, its own foot's fill, the ground to put on top). Sheets are 25-tile
# cliff sets in PixelLab's layout (256x512). A top or foot is the pixels equal to that fill at their place, cleaned by a
# 5x5 majority; the foot's fringe goes with it (`peel`, up to N pixels).
import sys, os
from collections import Counter, deque
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from cutsheet import CLIFF
D, R, C = 'art/worldtiles/w1/', 'assets/wip/rev/', 64
G = 'assets/wip/w1/sheets/granite-cliff.png'
E = lambda n: (D + f'edge/{n}.png', 0, 3)          # a ground's fill: its clean sheet's all-upper tile
S = lambda n: (R + f'sheets/{n}.png', 0, 6)        # a PixelLab cliff's own top
F = lambda n: (R + f'sheets/{n}.png', 2, 2)        # and its foot
def cliff(sheet, top, peel=0): return (R + f'sheets/{sheet}.png', S(sheet), F(sheet), E(top), peel)
CLIFFS = {
    'granite': (G, (G, 0, 6), (G, 2, 2), E('bedrock'), 7),
    'grass': (G, (G, 0, 6), (G, 2, 2), E('grass'), 7),
    'sand': cliff('cliff-sand', 'sand', 7), 'red': cliff('cliff-red', 'badlands', 7),
    'lava': cliff('cliff-basalt', 'lavarock', 7), 'dirt': cliff('cliff-dread', 'dreaddirt', 7),
    'moss': cliff('cliff-jungle', 'moss', 7), 'floor': cliff('cliff-jungle', 'floor', 7),
    'snow': cliff('cliff-snow', 'snow', 7), 'dry': cliff('cliff-ochre', 'savanna', 7),
    'snowwood': (R + 'sheets/cliff-snowwood.png', S('cliff-snowwood'), F('cliff-snowwood'), S('cliff-snowwood'), 2),
    'ice': (R + 'sheets/cliff-ice.png', S('cliff-ice'), F('cliff-ice'), S('cliff-ice'), 7),
}
# Rims over water, whose foot stays as drawn: only the top is laid with the ground's fill (sheet, its own top, the new one).
RETOP = {k: (R + f'sheets/{k}.png', S('cenote'), E('limestone')) for k in ('cenote', 'cenote-cut')}
def tile(ref):
    f, cx, cy = ref; return Image.open(f).convert('RGBA').crop((cx * C, cy * C, cx * C + C, cy * C + C)).load()
def retop(name):
    src, top, new = RETOP[name]; im = Image.open(src).convert('RGBA'); px = im.load(); T, N = tile(top), tile(new)
    old = Image.open(src).convert('RGBA').load()
    for y in range(72, 80):                     # a stray pale bar on the water under one wall: the water below it
        for x in range(25):
            if sum(old[x, y][:3]) > 300: px[x, y] = old[x, y + 24]
    for y in range(im.height):
        for x in range(im.width):
            cx, cy = x // C * C, y // C * C; q = [(a, b) for b in range(max(cy, y - 2), min(cy + C, y + 3)) for a in range(max(cx, x - 2), min(cx + C, x + 3))]
            if px[x, y] == old[x, y] and old[x, y][3] and 2 * sum(old[a, b][:3] == T[a % C, b % C][:3] for a, b in q) > len(q): px[x, y] = N[x % C, y % C]
    return im
def build(name):
    src, top, foot, new, peel = CLIFFS[name]; im = Image.open(src).convert('RGBA'); px = im.load(); W, H = im.size
    T, L, N = tile(top), tile(foot), tile(new)
    def majority(t):
        raw = [[px[x, y] == t[x % C, y % C] for x in range(W)] for y in range(H)]; out = [[False] * W for _ in range(H)]
        for cy in range(0, H, C):
            for cx in range(0, W, C):       # inside its own tile only
                for y in range(cy, cy + C):
                    for x in range(cx, cx + C):
                        n = k = 0
                        for yy in range(max(cy, y - 2), min(cy + C, y + 3)):
                            for xx in range(max(cx, x - 2), min(cx + C, x + 3)): k += 1; n += raw[yy][xx]
                        out[y][x] = n * 2 > k
        return out
    up, low = majority(T), majority(L)
    # The fringe: a colour much commoner within 5 px of the cut than in the rock well inside it.
    kind = {(c, r): {p[i] for i in (5, 6, 9, 10)} for c, r, p in CLIFF}
    def dist(tc, tr):
        x0, y0 = tc * C, tr * C; d = {(x, y): 0 for y in range(C) for x in range(C) if low[y0 + y][x0 + x]}; q = deque(d)
        while q:
            x, y = q.popleft()
            for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= a < C and 0 <= b < C and (a, b) not in d: d[(a, b)] = d[(x, y)] + 1; q.append((a, b))
        return d
    bin3 = lambda c: (c[0] // 12, c[1] // 12, c[2] // 12)
    edge, body = Counter(), Counter()
    for (tc, tr), v in kind.items():
        if len(v) < 2 or '0' not in v: continue
        for (x, y), d in dist(tc, tr).items():
            if d and not up[tr * C + y][tc * C + x]: (edge if d <= 4 else body if d >= 9 else Counter())[bin3(px[tc * C + x, tr * C + y])] += 1
    ne, nb = sum(edge.values()) or 1, sum(body.values()) or 1
    islow = lambda c: edge[bin3(c)] / ne > 1.6 * (body[bin3(c)] + 1) / nb and sum(c) > 110      # never the dark outline
    for (tc, tr) in {(x, y) for y in range(H // C) for x in range(W // C)}:
        x0, y0 = tc * C, tr * C; seen = set()
        for y in range(C):
            for x in range(C):
                if low[y0 + y][x0 + x]: seen.add((x, y))
                elif up[y0 + y][x0 + x]: px[x0 + x, y0 + y] = N[x, y]
        front = deque((x, y, 0) for x, y in seen)
        while front:
            x, y, d = front.popleft()
            if d >= peel: continue
            for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= a < C and 0 <= b < C and (a, b) not in seen and not up[y0 + b][x0 + a] and islow(px[x0 + a, y0 + b][:3]): seen.add((a, b)); front.append((a, b, d + 1))
        for x, y in seen: px[x0 + x, y0 + y] = (0, 0, 0, 0)
        if not seen: continue
        left = {(x, y) for y in range(C) for x in range(C)} - seen      # loose specks the peel left behind
        while left:
            o = left.pop(); part = [o]
            for x, y in part:
                for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if q in left: left.discard(q); part.append(q)
            if len(part) < 40:
                for x, y in part: px[x0 + x, y0 + y] = (0, 0, 0, 0)
    os.makedirs(D + 'cliff', exist_ok=True); im.save(D + f'cliff/{name}.png', optimize=True); return name
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    want = [a for a in sys.argv[1:] if a in CLIFFS] or ([] if sys.argv[1:] else [n for n, v in CLIFFS.items() if os.path.exists(v[0])])
    with ProcessPoolExecutor(4) as ex:
        for n in ex.map(build, want): print('cliff/' + n)
    for n in [a for a in sys.argv[1:] if a in RETOP] or ([] if sys.argv[1:] else RETOP): retop(n).save(D + f'{n}.png', optimize=True); print(n)
