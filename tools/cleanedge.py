# Clean edges for the open world's flat grounds (docs/world/ART-REVISION.md T/G): each ground's fill cut to an organic
# outline, the rest transparent, so it lies on any ground listed before it with no strip of a third between them. One
# sheet a ground, art/worldtiles/w1/edge/<name>.png: the 16 corner tiles in PixelLab's order, then SHAPES more outlines
# of each mixed corner (the tiler's variants, picked by position, so a long edge doesn't repeat every square).
#   python3 tools/cleanedge.py assets/wip/rev/edges.json [name...]      (Pillow, numpy)
# edges.json: {name: {fill: [png, col, row], edge: ground|worn|paved, rim: 0..1}}. `edge` is how far the outline wanders.
# Every tile's outline crosses its sides at the same places (one noise, the same for all, along them), so any two join.
import sys, json, os
import numpy as np
from PIL import Image
P16 = 'UULU ULUL LULL UULL LUUL ULLL LLLL LLLU ULUU LLUU LLUL LULU UUUU UUUL ULLU LUUU'.split()
D, C, SHAPES = 'art/worldtiles/w1/', 64, 3
KIND = {   # amplitude (px) of the noise at 32, 16, 8 and 3 px, and of the part that differs between shapes
    'ground': ((7, 5.5, 3, 1.5), 17), 'worn': ((4, 3.5, 2, 1.2), 9), 'paved': ((1, 1.5, 1.6, 0.8), 3)}

def tilenoise(rng, wave):
    """Smooth noise, -1..1, that repeats every tile."""
    n = max(2, round(C / wave)); g = rng.uniform(-1, 1, (n, n)); t = np.arange(C) * n / C; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f); j = (i + 1) % n
    a = g[np.ix_(i, i)]; b = g[np.ix_(i, j)]; c = g[np.ix_(j, i)]; d = g[np.ix_(j, j)]; fx, fy = f[None, :], f[:, None]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

def solid(m, least=60):
    """Loose bits and pinholes under `least` px (none of them touching a side of the tile) go."""
    m = m.copy(); seen = np.zeros_like(m)
    for y0 in range(C):
        for x0 in range(C):
            if seen[y0, x0]: continue
            v = m[y0, x0]; seen[y0, x0] = True; Q = [(y0, x0)]; side = False
            for y, x in Q:
                side = side or y in (0, C - 1) or x in (0, C - 1)
                for a, b in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if 0 <= a < C and 0 <= b < C and not seen[a, b] and m[a, b] == v: seen[a, b] = True; Q.append((a, b))
            if len(Q) < least and not side:
                for y, x in Q: m[y, x] = not v
    return m

def masks(kind, seed):
    amps, own = KIND[kind]; rng = np.random.default_rng(seed)
    base = sum(a * tilenoise(rng, w) for a, w in zip(amps, (32, 16, 8, 3)))
    t = (np.arange(C) + 0.5) / C; fx, fy = t[None, :], t[:, None]      # straight ramps: a corner's outline is a curve, not a box
    # nothing of a shape's own at a tile's sides
    e = np.clip(np.minimum(t, 1 - t) * 4.5, 0, 1); win = e[None, :] * e[:, None]
    out = []
    codes = P16 + [k for _ in range(SHAPES) for k in P16 if len(set(k)) == 2]
    for k in codes:
        if len(set(k)) == 1: out.append((k, np.full((C, C), k[0] == 'U'))); continue
        nw, ne, sw, se = (1.0 if ch == 'U' else -1.0 for ch in k)
        f = (nw * (1 - fx) + ne * fx) * (1 - fy) + (sw * (1 - fx) + se * fx) * fy
        if k in ('ULLU', 'LUUL'): f = f - 0.10 * win          # two corners: the lower ground runs between them
        v = own * win * (0.65 * tilenoise(rng, 32) + 0.35 * tilenoise(rng, 13))
        m = (f + (base + v) * 2 / C) > 0
        for _ in range(2):                                     # no lone pixels or pinholes
            q = np.pad(m, 1, mode='edge').astype(int); n = sum(np.roll(np.roll(q, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dx or dy)[1:-1, 1:-1]
            m = np.where(n <= 2, False, np.where(n >= 6, True, m))
        out.append((k, solid(m)))
    return out

def build(name, spec):
    f, cx, cy = spec['fill']; fill = np.array(Image.open(f if f.startswith('assets') else D + f).convert('RGBA').crop((cx * C, cy * C, cx * C + C, cy * C + C)))
    ms = masks(spec.get('edge', 'ground'), sum(ord(c) * (i + 7) for i, c in enumerate(name))); rows = (len(ms) + 3) // 4
    sheet = np.zeros((rows * C, 4 * C, 4), np.uint8); rim = spec.get('rim', 0.16)
    for i, (k, m) in enumerate(ms):
        t = fill.copy(); t[~m] = 0
        # The ground's own outermost pixel a little darker, below and to the right most (the light is upper left).
        q = np.pad(m, 1, mode='edge'); out_se = ~q[2:, 1:-1] | ~q[1:-1, 2:]; out_nw = ~q[:-2, 1:-1] | ~q[1:-1, :-2]
        for w, amt in ((m & out_nw & ~out_se, rim * 0.5), (m & out_se, rim)):
            t[w, :3] = (t[w, :3] * (1 - amt)).astype(np.uint8)
        y, x = (i // 4) * C, (i % 4) * C; sheet[y:y + C, x:x + C] = t
    os.makedirs(D + 'edge', exist_ok=True); im = Image.fromarray(sheet)
    im.save(D + f'edge/{name}.png', optimize=True)
    return [k for k, _ in ms]

if __name__ == '__main__':
    J = json.load(open(sys.argv[1])); want = sys.argv[2:]
    for n, s in J.items():
        if want and n not in want: continue
        codes = build(n, s)
    print('corners: [' + ', '.join(codes) + ']'); print(len(J) if not want else len(want), 'sheets')
