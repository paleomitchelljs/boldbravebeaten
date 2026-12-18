# Silt Halls (Ingouma 3) on Lower Guk's west and middle: the river in from the north-east, the knot of tunnels.
PLACE = 'ingouma_silt'
TRACE = ['gukbottom', '--crop=0,0,1250,1120', '--cols=52', '--grow=0', '--scale=2', '--water=_']
LETTERS = {'U': (.83, .07), 'w': (.73, .3), 'O': (.08, .47), 'c': (.13, .52), 'f': (.33, .56), 'I': (.29, .62),
           'r': (.62, .62), 'E': (.67, .58), 'd': (.5, .72), 'h': (.52, .95), 'y': (.2, .76), 'p': (.8, .86),
           'b': (.85, .88), 'q': (.92, .62), 'X': (.97, .74)}
START = 'U'
PROPS = [
    ('guk_brazier_tall', 'A brazier of green lake-weed fire', 6, (.5, .55), 40, {'light': 4}),
    ('guk_brazier', 'A bronze froglok brazier, low-burning', 4, 'U', 30, {'light': 3}),
    ('guk_idol', 'A stone frog-king, worn smooth by hands', 2, 'w', 6, None),
    ('guk_deadfrog', 'A knight of the Host, dead a long time', 3, 'd', 10, {'solid': False}),
    ('guk_cage', 'A cage, its door hanging', 3, 'f', 9, None),
    ('guk_barrel', "One of Brother Wenmar's barrels, nailed shut", 4, 'p', 7, None),
    ('guk_altar', 'A bier of stone, candles and a coral staff', 1, 'y', 4, None),
    ('guk_well', 'A drowned well, the water black and still', 1, 'O', 8, None),
    ('guk_planks', 'Rotten planks, a raider bunk', 3, 'r', 8, {'solid': False}),
]
