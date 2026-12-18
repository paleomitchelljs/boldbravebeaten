# The Giants' Hold (Ice fortress 2) on Permafrost's middle: ice tunnels round the giants' stone halls (stone floor
# ⊟ where the synopsis shows worked grey stone): the Great Hall south-west, the forge rooms beside it.
PLACE = 'ice_hold'
TRACE = ['permafrost', '--crop=20,560,760,1250', '--cols=34', '--grow=0', '--scale=2', '--water=']
LETTERS = {'U': (.5, .03), 'w': (.5, .1), 'Q': (.3, .8), 'm': (.38, .8), 'F': (.55, .78), 'a': (.6, .74),
           'c': (.15, .45), 's': (.6, .45), 'C': (.05, .92), 'D': (.85, .95)}
START = 'U'
def EDIT(g):
    H, W = len(g), len(g[0])
    for (x0, y0, x1, y1) in ((130, 1100, 330, 1185), (330, 1065, 470, 1150), (470, 1085, 520, 1130)):
        for y in range(int((y0 - 560) / 740 * 34 * 2) + 2, int((y1 - 560) / 740 * 34 * 2) + 2):
            for x in range(int((x0 - 20) / 740 * 34 * 2) + 2, int((x1 - 20) / 740 * 34 * 2) + 2):
                if 0 <= y < H and 0 <= x < W and g[y][x] == '.': g[y][x] = '⊟'
PROPS = [
    ('ice_songpillar', 'A song-hall pillar: giants in procession round it', 3, 's', 6, None),
    ('ice_throne', 'A chair of blue ice, furs over it', 1, 'Q', 3, None),
    ('ice_meadtable', 'The mead-table', 2, 'm', 5, None),
    ('ice_forge', 'The cold-forge: an anvil by a frozen trough', 1, 'F', 4, None),
    ('ice_statue', 'A giant in stone, axe on shoulder', 4, (.35, .78), 16, None),
    ('ice_torch', 'A torch of cold blue flame', 8, (.5, .5), 40, {'light': 4}),
    ('ice_boulders', 'Ice boulders', 6, (.5, .4), 40, None),
    ('ice_rock', 'A dark rock frozen in the floor', 6, (.5, .5), 40, None),
]
