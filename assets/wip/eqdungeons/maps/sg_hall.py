# The Green Hall (Shegambea 3) after the City of Mist's walled compound: one long walled rectangle, the gate on the
# east; inside, moss courts (,) between slate-floored halls (.): the west range (the Hospice, the Archive) round an
# octagon pavilion; the great octagon at the centre under its pyramid roof (the Court of Audience, the empty Throne);
# two more pavilions (the Envoys' Gallery north, the stair to the Gardens south); the Marshal's barracks south-east;
# the fountain court by the gate.
PLACE = 'sg_hall'
SIZE = (84, 46)
LETTERS = {'U': (80, 21), 'V': (42, 18), 'T': (42, 14), 'c': [(38, 22), (46, 22)], 'A': (10, 26), 'h': [(6, 22), (14, 22), (6, 30)],
           'a': (16, 8), 'e': (56, 9), 'j': (52, 7), 'k': (64, 35), 'm': (70, 36), 'D': (34, 34)}
START = 'U'

def box(g, x0, y0, x1, y1, ch):
    for y in range(y0, y1):
        for x in range(x0, x1): g[y][x] = ch

def walls(g, x0, y0, x1, y1, doors):          # two thick; a door cuts through both
    for x in range(x0, x1 + 1):
        for t in (0, 1): g[y0 + t][x] = '#'; g[y1 - t][x] = '#'
    for y in range(y0, y1 + 1):
        for t in (0, 1): g[y][x0 + t] = '#'; g[y][x1 - t] = '#'
    for x, y in doors:
        g[y][x] = '.'
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if g[ny][nx] == '#' and (ny in (y0, y0 + 1, y1, y1 - 1) and nx == x or nx in (x0, x0 + 1, x1, x1 - 1) and ny == y): g[ny][nx] = '.'

def octagon(g, cx, cy, r, door):
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            d = abs(x - cx) + abs(y - cy)
            if abs(x - cx) <= r and abs(y - cy) <= r and d <= r * 1.45:
                edge = abs(x - cx) >= r - 1 or abs(y - cy) >= r - 1 or d > (r - 2) * 1.45
                g[y][x] = '#' if edge else '.'
    for dx, dy in door:
        for st in (0, 1):
            sx = -1 if dx > 0 else 1 if dx < 0 else 0; sy = -1 if dy > 0 else 1 if dy < 0 else 0
            g[cy + dy + st * sy][cx + dx + st * sx] = '.'

def EDIT(g):
    box(g, 3, 3, 81, 43, ',')                       # the moss courts inside the compound wall
    walls(g, 2, 2, 81, 43, [(81, 20), (81, 21), (81, 22), (82, 21)])
    box(g, 82, 19, 84, 24, '.')                     # the gate passage east
    for y in range(3, 43): g[y][24] = '#'; g[y][25] = '#'   # the dividing wall west, a door through it
    for x in (24, 25): g[21][x] = ','; g[22][x] = ','
    box(g, 4, 18, 19, 35, '.'); walls(g, 4, 18, 19, 35, [(19, 25), (19, 26)])     # the Hospice (west range)
    octagon(g, 16, 8, 5, [(0, 5), (1, 5)])          # the Archive pavilion
    octagon(g, 42, 19, 9, [(0, 9), (1, 9), (-9, 0), (9, 0)])   # the Court of Audience, under the pyramid roof
    octagon(g, 55, 8, 5, [(0, 5), (1, 5)])          # the Envoys' Gallery
    octagon(g, 34, 34, 5, [(0, -5), (1, -5)])       # the pavilion over the stair down
    box(g, 58, 30, 77, 41, '.'); walls(g, 58, 30, 77, 41, [(66, 30), (67, 30)])   # the Marshal's barracks
    box(g, 60, 15, 72, 27, '.')                     # the fountain court by the gate (slate)
    for x in range(30, 82): g[21][x] = '.' if g[21][x] == ',' else g[21][x]   # the processional way
PROPS = [
    ('mist_throne', 'The Throne of the Long Peace, empty', 1, 'T', 3, None),
    ('mist_rug', 'A faded red rug', 4, (60, 21), 22, {'solid': False}),
    ('mist_table', 'A table set for envoys who do not eat', 2, 'c', 6, None),
    ('mist_statue', 'A governor in stone', 6, (66, 21), 8, None),
    ('mist_cot', 'A clean bed in the Hospice', 6, 'A', 7, None),
    ('mist_lamppost', 'A stone lamp, burning pale green', 10, (42, 22), 40, {'light': 4}),
    ('mist_jars', 'Sealed jars of the archive', 1, 'a', 4, None),
]
