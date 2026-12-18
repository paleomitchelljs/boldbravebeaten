# The Blue Warrens (Ice fortress 1b) on Permafrost's north: open ice caverns strewn with boulders, the way in at the
# top, Hohima's great cavern east, the sled-run west, the low tunnel south-east toward the Court.
PLACE = 'ice_warrens'
TRACE = ['permafrost', '--crop=190,20,1110,560', '--cols=40', '--grow=0', '--scale=2', '--water=']
LETTERS = {'U': (.58, .04), 'I': (.35, .3), 'H': (.78, .5), 'h': (.72, .58), 'g': [(.45, .45), (.25, .55)],
           'r': (.12, .62), 's': (.85, .4), 'x': (.6, .75), 'c': (.3, .8), 'j': (.5, .9), 'W': (.9, .95), 'Z': (.2, .9)}
SECRETS = 'Z'
START = 'U'
PROPS = [
    ('ice_boulders', 'Ice boulders fallen from the roof', 10, (.5, .5), 60, None),
    ('ice_rock', 'A dark rock frozen in the floor', 8, (.5, .5), 60, None),
    ('ice_idol', "The Snow-Mother, in ice, spoons pushed into her as gifts", 1, 'I', 4, None),
    ('ice_sled', 'A bone sled heaped with stolen pots', 3, 'r', 8, None),
    ('ice_torch', 'A torch of cold blue flame', 5, (.6, .5), 40, {'light': 3}),
]
