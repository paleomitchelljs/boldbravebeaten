# The Strata (Ngoumigami 2) on Kaesora's middle: the long shaft at the north (the Colony Shaft), the knot of rooms
# round it (the colony's chapter house), the earth tunnels winding west and south down the Keeping layers.
PLACE = 'ng_strata'
TRACE = ['kaesora', '--crop=360,0,1060,830', '--cols=34', '--grow=0', '--scale=2', '--water=']
LETTERS = {'U': (.68, .03), 'O': (.68, .2), 'o': (.6, .36), 'j': (.7, .4), 'G': (.88, .3), 'n': (.9, .4),
           'p': (.25, .38), 'P': (.2, .36), 'f': (.12, .42), 'w': (.05, .48), 'S': (.45, .55), 'k': (.35, .62), 'h': (.3, .7),
           'q': (.2, .66), 'c': (.6, .65), 'b': (.4, .88), 'B': (.5, .92), 'D': (.33, .97), 'F': (.75, .8),
           'C': (.85, .72)}
START = 'U'

def EDIT(g):
    for y in range(58, 72):                   # the flooded foot by the Sea Cave
        for x in range(48, 66):
            if g[y][x] == '.' and (x - 57) ** 2 / 81 + (y - 65) ** 2 / 36 <= 1: g[y][x] = '_'
PROPS = [
    ('kae_rocks', 'Fallen rock from a Keeping above', 6, (.5, .5), 60, None),
    ('kae_lamp', "A keeper's lamp, still burning green", 6, (.5, .45), 60, {'light': 3}),
    ('kae_totem', "A Keeping's ancestor-post", 3, 'G', 8, None),
    ('kae_sarcophagus', 'A sealed ossuary, warnings in three scripts', 3, 'p', 8, None),
    ('kae_bookpile', 'A heap of dig journals', 2, 'n', 6, {'solid': False}),
    ('kae_pew', "The chapter house's benches", 2, 'G', 6, None),
]
