# EQ dungeons: the ember/cinder sheets regraded to Solusek's palette (grey-violet basalt 403840 2B2327, red lava
# D91600 F62A00) into art/worldtiles/eq/sol/; data/tilesets.yaml eq_sol points at them (ember_basalt untouched).
#   ~/.venvs/worldsim/bin/python assets/wip/eqdungeons/solgrade.py
import colorsys
from PIL import Image
SRC = 'art/worldtiles/'; OUT = 'art/worldtiles/eq/sol/'
ROCK = ['cinder/cave-clutter.png', 'cinder/cave-decor.png', 'cinder/cave-wall.png', 'cinder/lava-floor-cut.png',
        'cinder/lava-floor.png', 'cinder/mine-wall.png']
LAVA = ['ember/lava-anim.png', 'ember/lava-spurt.png']

def grade(f, fn):
    im = Image.open(SRC + f).convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            px[x, y] = tuple(round(c * 255) for c in colorsys.hsv_to_rgb(*fn(h, s, v))) + (a,)
    im.save(OUT + f.split('/')[-1])

def rock(h, s, v):
    if s > 0.45 and v > 0.55 and (h < 0.14 or h > 0.95): return (h * 0.5, min(1, s * 1.05), v)   # glowing lava, embers: redder
    return (0.88, s * 0.28, v * 0.82)              # umber rock -> grey-violet basalt, a little darker

def lava(h, s, v):
    return (max(0.0, h * 0.42), min(1, s * 1.08), v * (0.92 if h > 0.08 else 1))   # orange-yellow -> red-orange

for f in ROCK: grade(f, rock)
for f in LAVA: grade(f, lava)
print('ok')
