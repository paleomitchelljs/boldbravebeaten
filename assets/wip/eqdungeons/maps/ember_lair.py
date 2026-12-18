# The Throat (Exeomo 4) after Nagafen's Lair: an octagon hall ringed with lava in its corners, a broad stair climbing
# to the raised floor where the dragon lies, the tunnel in from the north.
PLACE = 'ember_lair'
TRACE = ['soldungb', '--crop=1050,1130,1380,1560', '--cols=34', '--grow=0', '--water=']
LETTERS = {'V': (.48, .04), 'o': (.3, .45), 'd': (.5, .78), 'H': (.62, .88), 'O': (.35, .85)}
START = 'V'

def EDIT(g):
    H, W = len(g), len(g[0])
    for y in range(14, 22):                    # the stair up to the dragon's floor
        for x in range(15, 21):
            if g[y][x] == '.': g[y][x] = '/'
PROPS = [
    ('sol_hoard', "The dragon's hoard", 1, 'H', 4, {'solid': False}),
    ('sol_dragonstatue', 'A dragon in black stone, rubies for eyes', 2, 'V', 8, None),
    ('sol_wrapped', 'One of the last who came for the dragon, wrapped and laid out', 3, 'O', 6, None),
    ('sol_spire', 'A spire of black rock, its cracks aglow', 3, (.5, .6), 14, None),
]
