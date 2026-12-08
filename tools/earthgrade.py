# The art pass's earth grade (2026-12-07): the open world's grounds toward muted, earthy mid-tones (EverQuest /
# Morrowind), every sheet the w1 terrains draw from (assets/wip/artpass/ground-sheets.txt) and the vegetation prop
# sheets (prop-sheets.txt) by one colour function, so
# sheets that met before still meet. Saturated greens and yellows lose the most; greens lean olive, yellows ochre;
# bright saturated colours come down in value; blues and greys are touched lightly.
#   ~/.venvs/worldsim/bin/python tools/earthgrade.py [--undo] [--k 1.0]
# The first run copies each sheet to assets/wip/artpass/orig/ (kept); every run grades from those copies, so it can be
# re-run with another --k (strength) and --undo puts them back.
# A fresh clone has no orig/ (git-ignored): first check the sheets out at c2b9695d (before the grade) and run once.
import sys, os, shutil, colorsys
from PIL import Image
LISTS = ['assets/wip/artpass/ground-sheets.txt', 'assets/wip/artpass/prop-sheets.txt']   # grounds; the trees and plants on them
ORIG = 'assets/wip/artpass/orig'
args = sys.argv[1:]
K = float(args[args.index('--k') + 1]) if '--k' in args else 1.0

def band(h, lo, hi, soft=12):
    """1 inside [lo, hi] degrees, easing to 0 over `soft` degrees outside."""
    if lo <= h <= hi: return 1.0
    d = lo - h if h < lo else h - hi
    return max(0.0, 1 - d / soft)

def grade(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    H = h * 360
    green, yellow, blue = band(H, 70, 150), band(H, 35, 69), band(H, 170, 230)
    # Saturation: strong colours compressed most (a lime is pulled further than an olive).
    cut = (0.24 * green + 0.30 * yellow + 0.12 * blue) * K
    s2 = s * (1 - cut * (0.5 + 0.5 * s))
    # Hue: greens toward olive (85), yellows toward ochre (40).
    H2 = H + ((80 - H) * 0.4 * green + (40 - H) * 0.3 * yellow) * K
    # Value: bright saturated greens and yellows come down; deep shadows lift a little and warm (no inky black).
    v2 = v * (1 - (0.30 * green + 0.10 * yellow) * K * s)
    if v2 < 0.22: v2 = v2 + (0.22 - v2) * 0.25 * K
    r2, g2, b2 = colorsys.hsv_to_rgb((H2 % 360) / 360, max(0, min(1, s2)), max(0, min(1, v2)))
    return int(r2 * 255 + 0.5), int(g2 * 255 + 0.5), int(b2 * 255 + 0.5)

files = [l.strip() for L in LISTS for l in open(L) if l.strip()]
os.makedirs(ORIG, exist_ok=True)
cache = {}
for f in files:
    o = os.path.join(ORIG, f.replace('/', '__'))
    if not os.path.exists(o): shutil.copy2(f, o)
    if '--undo' in args: shutil.copy2(o, f); continue
    im = Image.open(o).convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if not p[3]: continue
            c = cache.get(p[:3])
            if c is None: c = cache[p[:3]] = grade(*p[:3])
            px[x, y] = c + (p[3],)
    im.save(f)
print(('restored ' if '--undo' in args else f'graded k={K} ') + str(len(files)) + ' sheets')
