# Puts a re-rolled sheet's chained ground back to the plain version the tileset draws, from the sheet it replaces
# (tools/w1sheet.py swaps to assets/world/w1-grounds.json, whose grass no longer matches the committed plain sheets:
# world HANDOFF). Every pixel equal to the raw ground's pixel at that place in the tile (PixelLab pastes a chained base
# exactly) becomes the old plain sheet's pixel there; old_raw and old_plain's all-lower tile (--tile=x,y px) give the
# map. Then cut it (tools/cutsheet.py) and grade it (tools/earthgrade.py).
#   python3 tools/plainswap.py new_raw.png old_raw.png old_plain.png out.png [--tile=128,128]   (128,128: a cliff set's)
import sys
from PIL import Image
a = [x for x in sys.argv[1:] if not x.startswith('--')]
new, oraw, oplain, out = a
tx, ty = 0, 0
for x in sys.argv:
    if x.startswith('--tile='): tx, ty = map(int, x.split('=')[1].split(','))
R, P = Image.open(oraw).convert('RGBA').load(), Image.open(oplain).convert('RGBA').load()
raw = {(x, y): R[tx + x, ty + y] for x in range(64) for y in range(64)}
plain = {(x, y): P[tx + x, ty + y] for x in range(64) for y in range(64)}
im = Image.open(new).convert('RGBA'); px = im.load(); n = 0
for y in range(im.height):
    for x in range(im.width):
        k = (x % 64, y % 64)
        if px[x, y] == raw[k]: px[x, y] = plain[k]; n += 1
im.save(out); print(out, n, 'pixels swapped')
