# The Fever Gardens (Shegambea 3f) after the City of Mist's walled garden west of the hall: a long cellar garden
# under the ossuary, beds of fungus in rows between slate walks, the jar-room at the east end, the drains beyond.
PLACE = 'sg_gardens'
SIZE = (48, 30)
LETTERS = {'Q': (42, 17), 'U': (4, 4), 'x': (44, 24), 'g': (8, 14), 'b': (38, 14), 'j': (30, 8), 'J': (40, 14), 'd': (8, 24),
           'f': [(12, 8), (16, 8), (20, 8), (24, 8), (12, 20), (16, 20), (20, 20), (24, 20)]}
START = 'U'

def EDIT(g):
    for y in range(3, 27):
        for x in range(3, 45): g[y][x] = ','         # the beds' earth
    for y in range(3, 27):
        for x in (6, 7, 28, 29): g[y][x] = '.'      # slate walks
    for x in range(3, 45):
        for y in (13, 14, 15): g[y][x] = '.'
    for y in range(9, 21):                           # the jar-room walls, two thick
        g[y][34] = '#'; g[y][35] = '#'
    for x in (34, 35): g[14][x] = '.'; g[15][x] = '.'
    for x in range(34, 45): g[9][x] = '#'; g[10][x] = '#'; g[19][x] = '#'; g[20][x] = '#'
    for y in range(20, 26):                          # the drains
        for x in range(40, 46): g[y][x] = '_'
PROPS = [
    ('mist_fungusbed', 'A fungus bed: pale caps on a plague-dead body', 8, (20, 12), 18, None),
    ('mist_jars', 'Sealed jars of the mother-culture', 3, 'J', 4, None),
    ('mist_lamppost', 'A stone lamp, burning pale green', 3, (20, 14), 20, {'light': 3}),
]
