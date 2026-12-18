# EQ dungeon doors on the open world: objects/door_*.png muted -> art/worldtiles/w1/eq-doors.png; rewrites the w1
# tileset's door lines (between the "# EQ dungeon doors" comment and the next prop not named door_).
#   ~/.venvs/worldsim/bin/python assets/wip/eqdungeons/doors.py
import colorsys, os, re
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__))
NAMES = ['door_minemouth', 'door_gobcave', 'door_wellstair', 'door_colonnade', 'door_seacave', 'door_fearface', 'door_cistern',
         'door_pavilion', 'door_gatehouse', 'door_drain', 'door_icegate', 'door_icehole']
SAT = {'door_icegate': 0.45, 'door_icehole': 0.55}
ims = []
for n in NAMES:
    im = Image.open(f'{D}/objects/{n}.png').convert('RGBA'); im = im.crop(im.getbbox()); px = im.load(); s = SAT.get(n, 0.72)
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            h, sa, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); r, g, b = colorsys.hsv_to_rgb(h, sa * s, v * 0.94)
            px[x, y] = (round(r * 255), round(g * 255), round(b * 255), a)
    ims.append((n, im))
W = sum(i.width + 4 for _, i in ims); H = max(i.height for _, i in ims)
sh = Image.new('RGBA', (W, H)); x = 0; lines = []
for n, im in ims:
    sh.paste(im, (x, 0)); lines.append(f'    {n}: [eq-doors.png, {x}, 0, {im.width}, {im.height}]'); x += im.width + 4
sh.save('art/worldtiles/w1/eq-doors.png')
t = open('data/tilesets.yaml').read()
a = t.index('    # EQ dungeon doors'); b = t.index('\n', a) + 1
e = b
while t[e:].startswith('    door_'): e = t.index('\n', e) + 1
t = t[:b] + '\n'.join(lines) + '\n' + t[e:]
open('data/tilesets.yaml', 'w').write(t); print(len(lines), 'doors')
