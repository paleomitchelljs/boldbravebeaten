# Rock sets painted green by the style image or the grass they were chained from (ART-IMPROVEMENT.md F4): every pixel
# with hue in --hue (degrees) to hue --to, saturation x --sat, value x --gain. Sheets changed in place.
#   python3 tools/degreen.py sheet.png ... [--hue=60,170] [--to=38] [--sat=0.35] [--gain=1.0]
import sys, colorsys
from PIL import Image
o = {a.split('=')[0]: a.split('=', 1)[1] for a in sys.argv if a.startswith('--')}
lo, hi = map(float, o.get('--hue', '60,170').split(',')); to, sat, gain = float(o.get('--to', 38)) / 360, float(o.get('--sat', 0.35)), float(o.get('--gain', 1))
for f in [a for a in sys.argv[1:] if not a.startswith('--')]:
    im = Image.open(f).convert('RGBA'); px = im.load(); n = 0
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if lo <= h * 360 <= hi:
                r, g, b = colorsys.hsv_to_rgb(to, s * sat, min(1, v * gain)); px[x, y] = (round(r * 255), round(g * 255), round(b * 255), a); n += 1
    im.save(f); print(f, n)
