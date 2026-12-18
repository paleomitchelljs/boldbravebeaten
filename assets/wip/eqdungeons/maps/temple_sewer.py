# The Sewers (lost temple T2) after Cazic-Thule's cistern rooms: round tanks of deep green water, each crossed by
# two plank bridges meeting at its centre, strung on sandstone passages; the drain tank in the middle (the grate down
# to the ritual chamber), the source grating north, the outfall east.
PLACE = 'temple_sewer'
TRACE = ['cazicthule', '--crop=290,410,1010,1010', '--cols=36', '--grow=0', '--scale=2', '--water=~']
TANKS = [(9, 30, 6), (52, 30, 6), (29, 53, 6), (49, 53, 6), (52, 11, 6), (29, 31, 5)]
LETTERS = {'Q': (57, 30), 'G': (16, 20), 'P': (52, 6), 'L': (29, 47), 'O': (62, 30), 'o': (40, 20), 'C': (6, 40), 'r': (44, 64),
           'g': (36, 31), 'k': (20, 40), 'a': (43, 51), 'b': (49, 49)}
WET = 'PLab'
START = 'G'

def EDIT(g):
    for y in range(2, 17):                    # the pyramid crater's rim is not the sewer
        for x in range(2, 34): g[y][x] = '#'
    for cx, cy, r in TANKS:
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r: g[y][x] = '~'
        for y in range(cy - r - 1, cy + r + 2):
            for x in range(cx - r - 1, cx + r + 2):
                if r * r < (x - cx) ** 2 + (y - cy) ** 2 <= (r + 1) ** 2 and g[y][x] == '#': g[y][x] = '_'
        for d in range(-r - 1, r + 2):
            for k in (0, 1):
                g[cy + k][cx + d] = '=' if g[cy + k][cx + d] in '~_' else '.' if g[cy + k][cx + d] == '#' else g[cy + k][cx + d]
                g[cy + d][cx + k] = '=' if g[cy + d][cx + k] in '~_' else '.' if g[cy + d][cx + k] == '#' else g[cy + d][cx + k]
    g[31][29] = 'X'                            # the drain grate at the middle tank's crossing (legend: on '=')
PROPS = [
    ('caz_totem', 'A fear-post of stacked faces', 3, 'G', 8, None),
    ('caz_bowl', 'An offering bowl, stained dark', 2, 'o', 8, None),
    ('caz_cage', 'A hanging cage, bones in the bottom', 2, 'r', 8, None),
]
