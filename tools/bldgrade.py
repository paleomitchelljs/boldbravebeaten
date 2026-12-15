# Building grade (the user, 2026-12-15: buildings stood out as another art style): every town building sheet
# (art/towns/**.png) toward the ground's look by one function: saturation x --sat, value pressed toward the ground's
# mid-tones (v' = lo + v * (hi - lo)), and a fine fixed grain on flat areas (a 4x4 ordered pattern, +-grain in value),
# so smooth roof and wall planes carry the tiles' texture. First run copies each sheet to assets/wip/bldgrade/orig/
# (git-ignored); every run grades from those copies; --undo puts them back.
#   ~/.venvs/worldsim/bin/python tools/bldgrade.py [--sat=0.72] [--lo=0.08] [--hi=0.86] [--grain=0.035] [--undo]
import sys, os, glob, shutil, colorsys
from PIL import Image
o = {a.split('=')[0]: float(a.split('=')[1]) for a in sys.argv if a.startswith('--') and '=' in a}
SAT, LO, HI, GR = o.get('--sat', 0.72), o.get('--lo', 0.08), o.get('--hi', 0.86), o.get('--grain', 0.035)
ORIG = 'assets/wip/bldgrade/orig'
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
files = sorted(glob.glob('art/towns/**/*.png', recursive=True))
for f in files:
    keep = os.path.join(ORIG, f)
    if not os.path.exists(keep): os.makedirs(os.path.dirname(keep), exist_ok=True); shutil.copy(f, keep)
    if '--undo' in sys.argv: shutil.copy(keep, f); continue
    im = Image.open(keep).convert('RGBA'); px = im.load(); W, H = im.size
    src = im.copy().load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = src[x, y]
            if not a: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            # grain only where the 4 neighbours match (a flat plane), not on edges and outlines
            flat = all(0 <= xx < W and 0 <= yy < H and src[xx, yy] == src[x, y] for xx, yy in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
            v2 = LO + v * (HI - LO) + ((BAYER[y % 4][x % 4] / 15 - 0.5) * 2 * GR if flat else 0)
            r2, g2, b2 = colorsys.hsv_to_rgb(h, s * SAT, min(1, max(0, v2)))
            px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
    im.save(f)
print(len(files), 'sheets', 'restored' if '--undo' in sys.argv else 'graded')
