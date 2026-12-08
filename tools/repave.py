# Redraw a wang paving tile's stone (the critique of 2026-12-07: a hard bevelled grid that fights the figures):
# running-bond setts, soft bevel, a tone per stone, a few cracks, period 64 px so the wang seams still meet. Only the
# stone pixels change (bluish-grey: blue above red); the ground and the rim between keep the art as drawn.
#   ~/.venvs/worldsim/bin/python tools/repave.py art/worldtiles/w1/pave-granite.png [more.png ...]
import sys
from PIL import Image

def h(x, y, s=0):
    v = (x * 73856093) ^ (y * 19349663) ^ (s * 83492791)
    v = (v ^ (v >> 13)) * 1274126177 & 0xffffffff
    return (v & 0xffff) / 65535.0

def sett(px, py):
    """Which stone a pixel is in, and where in it: rows 8 high, stones 16 wide, alternate rows offset 8."""
    X, Y = px % 64, py % 64
    row = Y // 8
    off = 8 if row % 2 else 0
    col = ((X + off) % 64) // 16
    return row, col, (X + off) % 16, Y % 8

def stone(px, py, base):
    row, col, u, v = sett(px, py)
    r0, g0, b0 = base
    if u == 15 or v == 7:                      # mortar
        d = -26
    else:
        d = (h(row, col, 1) - 0.5) * 18        # a tone per stone
        if v == 0: d += 7                      # soft lit top edge
        if v == 6: d -= 8                      # soft shade under
        if u == 0: d += 3
        d += (h(px, py, 2) - 0.5) * 6          # grain
        if h(row, col, 3) < 0.12:              # a crack across some stones
            cu = int(h(row, col, 4) * 10) + 2
            if abs((u - cu) - (v - 3)) == 0 and 1 <= v <= 5: d -= 22
    return tuple(max(0, min(255, int(c + d))) for c in (r0, g0, b0))

for f in sys.argv[1:]:
    im = Image.open(f).convert('RGBA'); P = im.load()
    W, H = im.size
    st = [P[x, y] for y in range(H) for x in range(W) if P[x, y][3] > 0 and P[x, y][2] > P[x, y][0] + 8]
    if not st: print(f, 'no stone'); continue
    base = tuple(sum(c[i] for c in st) // len(st) for i in range(3))
    n = 0
    for y in range(H):
        for x in range(W):
            r, g, b, a = P[x, y]
            if a and b > r + 8:
                P[x, y] = stone(x, y, base) + (a,); n += 1
    im.save(f); print(f, 'base', base, n, 'stone px')
