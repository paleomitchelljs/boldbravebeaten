# Deep Throne (Ingouma 4) on Lower Guk's east: the chain of rooms north-south is the Seats of the Kings, the Last Door
# at its head; the round cavern south is the feast-floor and throne; the east rooms the larder; the south rooms the
# undercroft and the Gnaw.
PLACE = 'ingouma_throne'
TRACE = ['gukbottom', '--crop=560,100,1674,1642', '--cols=46', '--grow=0', '--scale=2', '--water=_']
LETTERS = {'z': (.65, .06), 'D': (.65, .02), 's': (.65, .3), 'X': (.03, .4), 'l': (.92, .45), 'o': (.6, .55), 'F': (.45, .76),
           'C': (.48, .78), 'K': (.44, .77), 'Q': (.44, .72), 't': (.36, .78), 'u': (.2, .97), 'G': (.08, .99)}
START = 'X'

def EDIT(g):
    # the chain: six seat-rooms strung on the north-south passage (Lower Guk's room chain)
    for cy in (8, 15, 22, 29, 36, 43):
        for y in range(cy - 2, cy + 3):
            for x in range(58, 68): g[y][x] = '.' if g[y][x] in '# ' else g[y][x]
    # the round cavern under its dome: an ellipse round the throne dais
    for y in range(88, 114):
        for x in range(26, 60):
            if ((x - 42) / 16) ** 2 + ((y - 101) / 12) ** 2 <= 1 and g[y][x] in '# ': g[y][x] = '.'
    for y in range(99, 104):
        for x in range(38, 47): g[y][x] = '|'
DAIS = 'K'
PROPS = [
    ('guk_throne', 'A seat of the kings, empty', 6, 's', 34, None),
    ('guk_brazier_tall', 'A brazier of green lake-weed fire', 8, 'Q', 15, {'light': 4}),
    ('guk_brazier', 'A bronze froglok brazier', 5, (.6, .3), 30, {'light': 3}),
    ('guk_well', "A stone rim round black water", 1, 'o', 5, None),
    ('guk_cage', 'A larder cage', 3, 'l', 8, None),
    ('guk_deadfrog', 'A gnawed knight', 2, 'u', 8, {'solid': False}),
    ('guk_altar', 'A stone table of the feast', 2, 'F', 8, None),
    ('guk_idol', 'A stone frog-king on the stair', 2, 'X', 10, None),
]
