# A style image per overhaul set: a 256-px reference (the family's look) beside the material (a flat swatch, 4x4 tiles),
# so the set keeps the reference's look and its own material's hue. ART-IMPROVEMENT.md S1.
#   ~/.venvs/worldsim/bin/python assets/wip/overhaul/style.py NAME OLD_SHEET X Y [COLOUR|--flat] [--ref shore|flat|cliff]
#   ~/.venvs/worldsim/bin/python assets/wip/overhaul/style.py NAME - 0 0 COLOUR --ref flat     (no old sheet: colour only)
#   ~/.venvs/worldsim/bin/python assets/wip/overhaul/style.py --refs                          (rebuild the three references)
# References (assets/wip/overhaul/ref-*.png):
#   shore = family.png (root-B grass over lake: dark bank; water edges only)
#   flat  = ov/savanna-grass.png's top-left 256 (soft border, no outline; dry/dry joins)
#   cliff = mesa.png's three strata faces (crisp lip, horizontal strata; cliff sets)
import sys
from PIL import Image
D = 'assets/wip/overhaul/'

def refs():
    Image.open(D + 'family.png').convert('RGBA').save(D + 'ref-shore.png')
    Image.open('art/worldtiles/w1/ov/savanna-grass.png').convert('RGBA').crop((0, 0, 256, 256)).save(D + 'ref-flat.png')
    m = Image.open('art/worldtiles/w1/mesa.png').convert('RGBA')
    c = Image.new('RGBA', (256, 256))
    for src, dst in (((128, 0, 256, 128), (0, 0)), ((0, 128, 128, 256), (128, 0)),
                     ((96, 384, 224, 512), (0, 128)), ((128, 128, 256, 256), (128, 128))):
        c.alpha_composite(m.crop(src), dst)
    c.save(D + 'ref-cliff.png')

args = [a for a in sys.argv[1:]]
if '--refs' in args: refs(); print('refs'); sys.exit()
ref = 'shore'
if '--ref' in args:
    i = args.index('--ref'); ref = args[i + 1]; del args[i:i + 2]
name, old, x, y = args[0], args[1], int(args[2]), int(args[3])
colour = args[4] if len(args) > 4 else None
if colour and colour != '--flat':   # flat swatch (a textured tile drags its texture in: overhaul wave 1)
    tile = Image.new('RGBA', (64, 64), colour)
else:
    t = Image.open(old).convert('RGBA').crop((x, y, x + 64, y + 64))
    if colour == '--flat': t = Image.new('RGBA', (64, 64), t.convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0)) + (255,))
    tile = t
out = Image.new('RGBA', (512, 256))
out.alpha_composite(Image.open(D + f'ref-{ref}.png').convert('RGBA'), (0, 0))
for i in range(4):
    for j in range(4): out.alpha_composite(tile, (256 + i * 64, j * 64))
out.convert('RGB').save(D + f'style/{name}.png'); print(name, ref)
