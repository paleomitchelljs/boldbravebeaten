# A style image per overhaul set: the family (assets/wip/overhaul/family.png: root-b's shore, 256 px) beside the material (the old
# sheet's all-upper tile, graded, tiled 4x4), so the set keeps the family's look and its own material's hue.
#   ~/.venvs/worldsim/bin/python assets/wip/overhaul/style.py NAME OLD_SHEET X Y [COLOUR|--flat]   (the material tile's top-left; a flat swatch beats a textured one)
import sys, json
from PIL import Image
name, old = sys.argv[1], sys.argv[2]
fam = Image.open('assets/wip/overhaul/family.png').convert('RGBA')   # root-b shoreline, 256 px
im = Image.open(old).convert('RGBA')
x, y = int(sys.argv[3]), int(sys.argv[4])
tile = im.crop((x, y, x + 64, y + 64))
if len(sys.argv) > 5 and sys.argv[5] != '--flat':   # a colour: flat swatch (an old textured tile drags its texture in: overhaul wave 1)
    tile = Image.new('RGBA', (64, 64), sys.argv[5])
elif '--flat' in sys.argv: tile = Image.new('RGBA', (64, 64), tuple(int(v) for v in tile.convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0))) + (255,))
out = Image.new('RGBA', (512, 256))
out.alpha_composite(fam, (0, 0))
for i in range(4):
    for j in range(4): out.alpha_composite(tile, (256 + i * 64, j * 64))
out.convert('RGB').save(f'assets/wip/overhaul/style/{name}.png'); print(name)
