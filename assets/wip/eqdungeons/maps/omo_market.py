# Drowned Market (Omomi 2) after Veksar: a walled lower town under a fallen roof of rock; a sunken plaza with the
# fountain, the stepped temple-house on the north side, black water filling the west, plank-barricaded alleys, the
# sea-arch east (the swim out). Hand-laid: Veksar's own top-down is roofed (synopsis landmarks, cutaway).
PLACE = 'omo_market'
SIZE = (60, 46)
LETTERS = {'A': (.95, .5), 'N': (52, 23), 'n': (9, 8), 'T': (34, 8), 'U': (.12, .1), 's': (.86, .86), 'd': (.45, .78), 'B': (.32, .6), 'c': (.62, .5), 'z': (.33, .45)}
START = 'U'

def box(g, x0, y0, x1, y1, ch='.'):
    for y in range(y0, y1):
        for x in range(x0, x1): g[y][x] = ch

def EDIT(g):
    box(g, 4, 3, 56, 43)                     # the walled lower town (the cavern under the fallen roof)
    box(g, 4, 3, 56, 4, '#'); box(g, 4, 42, 56, 43, '#')
    # blocks of drowned houses (wall stubs), leaving alleys two wide
    for x0, y0, w, h in ((8, 6, 8, 6), (20, 6, 6, 5), (44, 6, 9, 7), (8, 30, 7, 6), (40, 32, 6, 7), (48, 30, 5, 5),
                         (26, 34, 8, 5)):
        box(g, x0, y0, x0 + w, y0 + h, '#')
    box(g, 28, 4, 40, 14, '#')                # the temple-house: walls, a court inside
    box(g, 30, 6, 38, 12, '.'); box(g, 33, 12, 35, 15, '/')   # its steps down to the plaza
    box(g, 22, 16, 46, 28, '.')               # the sunken plaza
    box(g, 4, 14, 18, 40, '~')                # black water over the slid west half
    box(g, 18, 18, 22, 34, '_'); box(g, 4, 26, 18, 28, '=')   # wading edge; a plank walk across
    box(g, 54, 20, 60, 26, '_'); box(g, 56, 21, 60, 25, '~')  # the sea-arch east (swim out)
    for x, y in ((16, 14), (17, 14), (46, 22), (46, 23)): g[y][x] = ';'   # plank barricades in the alleys (rubble)
WET = 'BzA'
PROPS = [
    ('vek_fountain', 'The plaza fountain, its basin full of black water', 1, (34, 22), 4, None),
    ('vek_tree', 'A drowned tree hung with grey weed', 3, (34, 22), 12, None),
    ('vek_statue', 'A headless priest-statue by the temple steps', 3, (34, 15), 5, None),
    ('vek_column', 'A slimed column', 5, (34, 22), 12, None),
    ('vek_column_fallen', 'A fallen column', 2, (40, 30), 10, {'solid': False}),
    ('vek_rubble', 'Rubble from the fallen roof', 5, (30, 30), 25, None),
    ('vek_planks', 'A plank barricade across the alley', 3, (46, 22), 12, None),
    ('vek_stall', 'A drowned market stall', 3, 'd', 8, None),
    ('vek_anchor', 'An anchor dragged in by the sea', 1, 'A', 6, None),
    ('vek_lamppole', "A Lamp-Men's false light, unlit", 2, 'n', 6, {'light': 2}),
]
