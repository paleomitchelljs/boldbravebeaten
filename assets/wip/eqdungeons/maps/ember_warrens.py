# The Workings (Exeomo 2b) after Nagafen's Lair's kobold warrens: a tangle of narrow twisting galleries running north,
# rivers of lava along the east and west, the big ore chambers at the south end; the ways down to the lake south-west.
PLACE = 'ember_warrens'
TRACE = ['soldungb', '--crop=330,110,1010,1130', '--cols=32', '--grow=0', '--scale=2', '--water=']
LETTERS = {'m': (.5, .97), 'B': (.65, .04), 'U': (.75, .3), 'J': (.08, .5), 'Y': (.3, .9), 'N': (.92, .62),
           'n': (.88, .6), 'd': (.5, .75), '1': (.45, .5), '2': (.2, .6), '3': (.7, .15), '4': (.6, .85), '5': (.55, .3),
           'O': (.4, .62), 'C': (.75, .08), 'c': (.62, .8), 'T': (.68, .22), 'Z': (.8, .2), 'z': [(.35, .45), (.55, .9)],
           'a': [(.5, .82), (.4, .7)], 'b': [(.6, .5), (.3, .55)], 'e': [(.45, .85), (.7, .1)], 'f': [(.55, .78)],
           'g': [(.4, .4), (.6, .3)], 'i': (.48, .8), 'k': [(.25, .62)], 'o': [(.65, .18), (.35, .5)], 'q': (.58, .72)}
START = 'm'
SECRETS = 'Zz'
PROPS = [
    ('sol_toolrack', 'A rack of picks and sledges', 4, (.5, .5), 60, None),
    ('sol_cart', 'An ore cart on its side', 3, (.5, .8), 30, None),
    ('sol_gobtable', 'A goblin table, bones on it', 2, '5', 8, None),
    ('sol_divan', 'A heap of furs on a bench', 2, '5', 8, None),
    ('sol_cell', 'A cell cut in the rock', 1, '3', 8, None),
    ('sol_spire', 'A spire of black rock, its cracks aglow', 3, (.5, .4), 40, None),
]
