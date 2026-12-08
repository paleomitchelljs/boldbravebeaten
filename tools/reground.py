# Ground overhaul (docs/world/ART.md): an old sheet's fill to the new family's. Each pixel equal to the old fill tile's
# pixel at that place in its 64 cell (the plain sheets paste their fill exactly) becomes the new fill's pixel there, so
# an old set not yet re-rolled meets the new ground without a seam. Sheets are changed in place (originals in git).
#   python3 tools/reground.py OLD_TILE NEW_TILE sheet.png ... [--dry] [--near=N]
# A tile is a png, or png@x,y for the 64 cell at x,y of a sheet.
import sys
from PIL import Image
def tile(spec):
    f, _, at = spec.partition('@'); x, y = map(int, at.split(',')) if at else (0, 0)
    return Image.open(f).convert('RGBA').crop((x, y, x + 64, y + 64)).load()
a = [s for s in sys.argv[1:] if not s.startswith('--')]
dry = '--dry' in sys.argv
near = next((int(s[7:]) for s in sys.argv if s.startswith('--near=')), 0)
old, new = tile(a[0]), tile(a[1])
for f in a[2:]:
    im = Image.open(f).convert('RGBA'); px = im.load(); n = tot = 0
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if p[3] == 0: continue
            tot += 1; o = old[x % 64, y % 64]
            if p == o or (near and p[3] == o[3] and sum(abs(p[i] - o[i]) for i in range(3)) <= near):
                px[x, y] = new[x % 64, y % 64]; n += 1
    if not dry: im.save(f)
    print(f'{f}: {n}/{tot} ({100 * n // max(1, tot)}%)')
