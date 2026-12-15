# EQ biome pass (ART-IMPROVEMENT.md E): a luminance ramp from an EQ texture, for `relift.py --to`. N colours, each the
# mean of the texture's pixels in one luminance band; --match=TILE scales the ramp so its median luminance is TILE's
# (x --lift), so a ground keeps its brightness while taking the EQ hue. --sat scales saturation.
#   python3 tools/eqramp.py TEXTURE [--n=7] [--match=TILE] [--lift=1.0] [--sat=1.0] [--trim=0.05]
import sys, colorsys
from PIL import Image
o = {a.split('=')[0]: a.split('=')[1] for a in sys.argv if a.startswith('--')}
src = next(a for a in sys.argv[1:] if not a.startswith('--'))
n, trim, lift, sat = int(o.get('--n', 7)), float(o.get('--trim', 0.05)), float(o.get('--lift', 1)), float(o.get('--sat', 1))
lum = lambda p: 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]
px = sorted(Image.open(src).convert('RGB').get_flattened_data(), key=lum)
px = px[int(len(px) * trim):int(len(px) * (1 - trim))]
ramp = []
for i in range(n):
    b = px[len(px) * i // n:len(px) * (i + 1) // n]
    ramp.append(tuple(sum(p[k] for p in b) / len(b) for k in range(3)))
k = 1.0
if '--match' in o:
    t = sorted(map(lum, Image.open(o['--match']).convert('RGB').get_flattened_data()))
    k = t[len(t) // 2] / lum(ramp[n // 2])
out = []
for p in ramp:
    h, s, v = colorsys.rgb_to_hsv(*(min(255, c * k * lift) / 255 for c in p))
    out.append('%02X%02X%02X' % tuple(round(c * 255) for c in colorsys.hsv_to_rgb(h, min(1, s * sat), v)))
print(','.join(out))
