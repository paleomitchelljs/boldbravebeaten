# The Lava Lake (Exeomo 3b) after Nagafen's Lair's lava pool: an oval of lava in a rock bowl, a causeway across it
# north to south, Thewe's tower on the island at its middle; the warrens' ways come down from the north.
PLACE = 'ember_lake'
TRACE = ['soldungb', '--crop=640,1150,1060,1470', '--cols=42', '--grow=0', '--water=']
LETTERS = {'q': (25, 20), 'l': (.05, .55), 'j': (.3, .05), 'y': (.62, .05), 'т': (21, 16), 'X': (23, 16), 'e': (21, 18), 'в': (23, 18)}
START = 'l'

def EDIT(g):
    for y in range(6, 30):                      # the lava fills the bowl
        for x in range(10, 34):
            if ((x - 22) / 11) ** 2 + ((y - 17) / 11) ** 2 <= 1: g[y][x] = '$'
    for y in range(14, 21):                     # the island and its tower floor
        for x in range(19, 26): g[y][x] = '.'
    for y in list(range(4, 14)) + list(range(21, 31)):   # the causeway
        for x in (22, 23): g[y][x] = ')' if g[y][x] == '$' else ('.' if g[y][x] == '#' else g[y][x])
    for x in range(2, 20):                      # the way in from the hall, west
        for y in (17, 18): g[y][x] = ')' if g[y][x] == '$' else ('.' if g[y][x] == '#' else g[y][x])
PROPS = [('sol_spire', 'A spire of black rock, its cracks aglow', 4, (.5, .5), 22, None)]
