# Zone grounds (docs/world/ZONES.md): a new set's baked transition rim (a lime or orange line round each patch) to the
# lower ground's colours. A pixel with hue in --hue=LO,HI degrees and saturation >= --sat takes the colour of FILL (the
# lower ground's fill tile; its own colours are left) nearest its luminance x --dark. Sheets changed in place; --dry counts only.
#   python3 tools/rimfix.py FILL.png sheet.png ... --hue=70,140 --sat=0.45 [--dark=0.85] [--dry]
import sys, colorsys
from PIL import Image
o = {a.split('=')[0]: a.split('=', 1)[1] for a in sys.argv if a.startswith('--') and '=' in a}
a = [s for s in sys.argv[1:] if not s.startswith('--')]
lo, hi = map(float, o['--hue'].split(',')); smin = float(o.get('--sat', 0.45)); dark = float(o.get('--dark', 0.85))
lum = lambda p: 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]
fill = sorted(set(Image.open(a[0]).convert('RGB').get_flattened_data()), key=lum); own = set(fill)
for f in a[1:]:
    im = Image.open(f).convert('RGBA'); px = im.load(); n = 0
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if p[3] == 0 or p[:3] in own: continue
            h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in p[:3]))
            if s < smin or not (lo <= h * 360 <= hi): continue
            t = lum(p) * dark; q = min(fill, key=lambda c: abs(lum(c) - t))
            px[x, y] = (*q, p[3]); n += 1
    if '--dry' not in sys.argv: im.save(f)
    print(f, n)
