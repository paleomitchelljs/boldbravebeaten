# EQ biome pass (ART-IMPROVEMENT.md E): a re-rolled ground's leftover old pixels (bank rims, variants) to its new
# palette. A pixel whose hue is in the old ground's band (--hue=LO,HI degrees, saturation >= --sat) takes the new
# fill tile's colour at the same luminance quantile (old quantiles from OLD_TILE). Sheets changed in place.
#   python3 tools/rehue.py OLD_TILE NEW_TILE sheet.png ... [--hue=0,40] [--sat=0.25] [--rows=Y0,Y1] [--dry]
import sys, colorsys
from PIL import Image
o = {a.split('=')[0]: a.split('=', 1)[1] for a in sys.argv if a.startswith('--') and '=' in a}
a = [s for s in sys.argv[1:] if not s.startswith('--')]
lo, hi = map(float, o.get('--hue', '0,40').split(',')); smin = float(o.get('--sat', 0.25))
rows = tuple(map(int, o['--rows'].split(','))) if '--rows' in o else None
lum = lambda p: 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]
old = sorted(lum(p) for p in Image.open(a[0]).convert('RGB').get_flattened_data())
new = sorted(Image.open(a[1]).convert('RGB').get_flattened_data(), key=lum)
def q(l):   # quantile of l among the old tile's pixels
    import bisect; return bisect.bisect_left(old, l) / len(old)
for f in a[2:]:
    im = Image.open(f).convert('RGBA'); px = im.load(); n = 0
    for y in range(*(rows or (0, im.height))):
        for x in range(im.width):
            p = px[x, y]
            if p[3] == 0: continue
            h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in p[:3]))
            if s >= smin and lo <= h * 360 <= hi:
                c = new[min(len(new) - 1, int(q(lum(p)) * len(new)))]; px[x, y] = c + (p[3],); n += 1
    if '--dry' not in sys.argv: im.save(f)
    print(f, n)
