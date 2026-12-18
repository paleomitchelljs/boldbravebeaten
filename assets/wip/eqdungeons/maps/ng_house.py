# The Far House and the Sealed Stack (Ngoumigami 3) on Kaesora's two ends. West: the earthen cavern with five
# octagonal stone rooms set in it (the Kingless Ward, the West Stacks, the Hush, the Copying Room, Ewulonga's cell).
# East: the green-marble hall (the East Stacks) and its octagon apse (the Sealed Stack, Xalgoz's Lectern). A cut
# passage joins them. Room walls drawn over the trace; each room's door faces the cavern's middle.
PLACE = 'ng_house'
SIZE = (112, 76)
TRACES = [(['kaesora', '--crop=0,400,480,940', '--cols=32', '--grow=0', '--scale=2', '--water='], 0, 2),
          (['kaesora', '--crop=1180,210,1674,680', '--cols=32', '--grow=0', '--scale=2', '--water='], 50, 2)]
OCT = {'K': (36, 12, 5), 'w': (16, 31, 6), 'H': (54, 31, 6), 'g': (24, 55, 6), 'E': (47, 55, 5)}
LETTERS = {'U': (36, 24), 'K': (36, 12), 'L': (13, 29), 'w': (19, 33), 's': [(13, 33), (14, 34), (18, 28)],
           'H': (54, 29), 't': [(52, 33), (56, 33)], 'g': (24, 54), 'A': (21, 57), 'E': (47, 53), 'f': (49, 57),
           'v': (66, 22), 'e': (77, 17), 'a': (70, 32), 'r': (78, 35), 'R': (65, 40), 'X': (72, 53), 'l': (70, 51),
           'N': (74, 51)}
START = 'U'

def octo(dx, dy, r):
    return abs(dx) <= r and abs(dy) <= r and abs(dx) + abs(dy) <= r * 1.45

def ring(g, cx, cy, r, door):
    for y in range(cy - r - 1, cy + r + 2):
        for x in range(cx - r - 1, cx + r + 2):
            if octo(x - cx, y - cy, r) and not octo(x - cx, y - cy, r - 2): g[y][x] = '#'   # two thick
            elif octo(x - cx, y - cy, r - 2): g[y][x] = '.'
    (ddx, ddy) = door
    for k in (0, 1):                      # a two-wide door on the side toward (ddx, ddy)
        x, y = cx + round(ddx * (r - 0.5)) + (k if ddy else 0), cy + round(ddy * (r - 0.5)) + (k if ddx else 0)
        for st in (0, 1, 2):
            g[y + st * (1 if ddy > 0 else -1 if ddy < 0 else 0)][x + st * (1 if ddx > 0 else -1 if ddx < 0 else 0)] = '.'
        for st in (1, 2):
            g[y - st * (1 if ddy > 0 else -1 if ddy < 0 else 0)][x - st * (1 if ddx > 0 else -1 if ddx < 0 else 0)] = '.'

def EDIT(g):
    for r in g:                           # the cavern is earth; rooms (drawn below) marble
        for x, c in enumerate(r): r[x] = '∷' if c == '.' else c
    for y in range(30, 32):               # the cut passage west halls -> marble hall
        for x in range(40, 66): g[y][x] = '∷' if g[y][x] == '#' else g[y][x]
    for k, (cx, cy, r) in OCT.items():
        dx, dy = 36 - cx, 34 - cy
        door = (1 if dx > 3 else -1 if dx < -3 else 0, 0) if abs(dx) >= abs(dy) else (0, 1 if dy > 0 else -1)
        ring(g, cx, cy, r, door)
    for y in range(14, 46):               # the marble hall's walls, doors W (passage) and S (apse)
        for x in range(62, 84):
            if (y in (14, 15, 44, 45) or x in (62, 63, 82, 83)): g[y][x] = '#'
            else: g[y][x] = '.'
    for y in (30, 31): g[y][62] = '.'; g[y][63] = '.'
    ring(g, 72, 52, 6, (0, -1))
    for x in (71, 72): g[44][x] = '.'; g[45][x] = '.'
SECRETS = 'f'
PROPS = [
    ('kae_bookcase', 'Shelves of scroll-cases, five thousand years deep', 10, 'w', 6, None),
    ('kae_bookcase', 'Shelves of scroll-cases', 8, 'v', 10, None),
    ('kae_table', 'A copying desk, a lamp kept filled', 3, 'g', 5, None),
    ('kae_chair', "A copyist's chair", 3, 'g', 5, None),
    ('kae_pillar', 'A green marble pillar', 8, 'a', 12, None),
    ('kae_lectern', "The Lectern: a book open at the day's question", 1, 'l', 3, None),
    ('kae_sealdoor', 'A warded slab, the eye open', 1, 'X', 5, None),
    ('kae_sarcophagus', 'A king-less tomb', 2, 'K', 4, None),
    ('kae_lamp', 'A standing lamp of green fire', 8, (36, 34), 40, {'light': 3}),
    ('kae_web', 'Old webs', 4, (36, 40), 30, {'solid': False}),
    ('kae_totem', 'A carved ancestor-post', 3, 'U', 8, None),
    ('kae_bookpile', 'Toppled books', 3, 'H', 5, {'solid': False}),
]
