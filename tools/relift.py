# EQ biome pass (ART-IMPROVEMENT.md E): lift a ground's colours by one map. Every colour of TILE (its fill) becomes
# itself x --gain (HSV value, capped), --sat scales saturation; each sheet's pixels of exactly those colours follow.
# Run it on the tile last (or with the sheets in one call: the map is read first).
#   python3 tools/relift.py TILE sheet.png ... [--gain=1.25] [--sat=1.0]
# --to=HEX,HEX,...: instead, each colour to the target palette's colour at its luminance quantile (an EQ zone's palette).
# --keep (with --to): the target's hue and saturation at the colour's own luminance x --gain (keeps the texture's contrast).
import sys, colorsys
from PIL import Image
to = next((a[5:].split(',') for a in sys.argv if a.startswith('--to=')), None)
keep = '--keep' in sys.argv
o = {a.split('=')[0]: float(a.split('=')[1]) for a in sys.argv if a.startswith('--') and '=' in a and not a.startswith('--to=')}
a = [s for s in sys.argv[1:] if not s.startswith('--')]
g, sg = o.get('--gain', 1.25), o.get('--sat', 1.0)
m = {}
pix = list(Image.open(a[0]).convert('RGB').get_flattened_data())
lum = lambda p: 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]
if to:
    tp = sorted((tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) for h in to), key=lum); ls = sorted(map(lum, pix))
    import bisect
    for p in set(pix):   # quantile -> fractional index into the target ramp, blended
        f = bisect.bisect_left(ls, lum(p)) / len(ls) * (len(tp) - 1); i = min(int(f), len(tp) - 2); t = f - i
        q = [tp[i][k] * (1 - t) + tp[i + 1][k] * t for k in range(3)]
        if keep: q = [c * lum(p) * o.get('--gain', 1.0) / max(1, lum(q)) for c in q]
        m[p] = tuple(min(255, round(c)) for c in q)
for p in ([] if to else set(pix)):
    h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in p))
    m[p] = tuple(round(c * 255) for c in colorsys.hsv_to_rgb(h, min(1, s * sg), min(1, v * g)))
for f in dict.fromkeys(a):
    im = Image.open(f).convert('RGBA'); px = im.load(); n = 0
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if p[3] and p[:3] in m: px[x, y] = m[p[:3]] + (p[3],); n += 1
    im.save(f); print(f, n)
