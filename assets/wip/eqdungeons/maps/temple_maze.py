# The Maze (lost temple T3) after Cazic-Thule's square spiral: concentric walls round a sunken centre court, the way
# in winding the long way round, dead ends at each turn; the Statue Gallery at the heart.
PLACE = 'temple_maze'
SIZE = (64, 60)
LETTERS = {'N': (31, 58), 'E': (61, 29), 'W': (12, 12), 'C': (4, 4), 'o': (50, 46), 'b': (8, 50), '1': (54, 4),
           '2': (14, 44), '3': (44, 14), '4': (20, 20), '5': (40, 38), 'G': (31, 29)}
START = 'N'

def EDIT(g):
    W, H = 64, 60
    for y in range(2, H - 2):
        for x in range(2, W - 2): g[y][x] = '.'
    # rings of wall every 4 squares, each broken by one gap that walks round the spiral (Cazic-Thule's maze)
    gaps = [('s', 31), ('n', 20), ('e', 30), ('w', 26), ('s', 34), ('n', 29)]
    for i in range(6):                         # rings two thick, corridors two wide
        x0, y0, x1, y1 = 4 + 4 * i, 4 + 4 * i, W - 6 - 4 * i, H - 6 - 4 * i
        if x1 - x0 < 6 or y1 - y0 < 6: break
        for x in range(x0, x1 + 2):
            for t in (0, 1): g[y0 + t][x] = '#'; g[y1 + t][x] = '#'
        for y in range(y0, y1 + 2):
            for t in (0, 1): g[y][x0 + t] = '#'; g[y][x1 + t] = '#'
        side, at = gaps[i]
        for k in (0, 1):
            for t in (0, 1):
                if side == 's': g[y1 + t][at + k] = '.'
                if side == 'n': g[y0 + t][at + k] = '.'
                if side == 'e': g[at + k][x1 + t] = '.'
                if side == 'w': g[at + k][x0 + t] = '.'
        sx = (x0 + x1) // 2 + (5 if i % 2 else -5)  # a dead-end spur in each ring
        for t in (0, 1):
            g[y0 + 2][sx + t] = '#'; g[y0 + 3][sx + t] = '#'
    for x in (31, 32): g[H - 3][x] = '.'; g[H - 2][x] = '.'
    for y in (29, 30): g[y][W - 3] = '.'; g[y][W - 2] = '.'
PROPS = [
    ('caz_totem', 'A fear-post of stacked faces', 4, (29, 28), 26, None),
    ('caz_shrine', 'A little stepped shrine, an eye on its top', 2, 'G', 4, None),
    ('caz_bowl', 'An offering bowl', 2, 'G', 4, None),
]
