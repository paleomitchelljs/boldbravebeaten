# The White's Court (Ice fortress 3) on Permafrost's south-east: winding ice tunnels, the corridor of round pods (the
# Garden of the Kept), the emblem octagon east (the Court), the grey U-hall south-west (the Cold Vault and library).
PLACE = 'ice_court'
TRACE = ['permafrost', '--crop=240,880,1170,1660', '--cols=42', '--grow=0', '--scale=2', '--water=']
LETTERS = {'U': (.5, .06), 'T': (.95, .08), 'K': (.9, .38), 'k': (.5, .47), 'f': (.45, .47), 'r': (.6, .15),
           'Z': (.12, .86), 'v': (.18, .82), 'L': (.28, .76), 'B': (.33, .93), 'Y': (.75, .05), 'e': (.72, .3),
           'c': (.32, .58), 'o': (.29, .6)}
START = 'U'
def EDIT(g):
    H, W = len(g), len(g[0])
    for y in range(2, 40):                     # the corner of the Hold's tunnels inside this crop
        for x in range(2, 36): g[y][x] = '#'
    for (x0, y0, x1, y1) in ((250, 1420, 550, 1640), (660, 1255, 940, 1340), (1030, 1140, 1160, 1215)):
        for y in range(int((y0 - 880) / 930 * 42 * 2) + 2, int((y1 - 880) / 930 * 42 * 2) + 2):
            for x in range(int((x0 - 240) / 930 * 42 * 2) + 2, int((x1 - 240) / 930 * 42 * 2) + 2):
                if 0 <= y < H and 0 <= x < W and g[y][x] == '.': g[y][x] = '⊟'
PROPS = [
    ('ice_breathwell', 'The Breath-Well, cold mist pouring up', 1, 'B', 4, None),
    ('ice_library', "Shelves cut in the ice: the White's library", 3, 'L', 5, None),
    ('ice_monument', 'A white dragon coiled in white stone', 1, 'K', 5, None),
    ('ice_kept', 'One of the Kept, frozen standing', 6, 'k', 9, None),
    ('ice_scalepillar', 'A pillar of clear ice, a pale scale in its heart', 1, 'Z', 4, None),
    ('ice_statue', 'A giant in stone', 2, 'v', 6, None),
    ('ice_torch', 'A torch of cold blue flame', 8, (.6, .5), 40, {'light': 4}),
    ('ice_boulders', 'Ice boulders', 6, (.65, .25), 25, None),
    ('ice_rock', 'A dark rock frozen in the floor', 4, (.5, .7), 25, None),
]
