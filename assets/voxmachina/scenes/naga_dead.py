# The dead naga for 1.26, from raw/nagaDead: the raised head hangs limp over its own coil (raw/nagaDrop, an edit of
# the rough one `seed` lays out) and every eye shuts.   -> cut/naga-dead.png
import sys
from kit import *
def about(im, deg, c):
    """Turned about c, same canvas, pixels kept hard."""
    b = im.resize((im.width * 4, im.height * 4), 0).rotate(deg, Image.NEAREST, center=(c[0] * 4, c[1] * 4)); return hard(b.resize(im.size, 0))
def lift(im, ok):
    """Cuts the pixels where ok(x, y) out of im and returns them alone."""
    o = Image.new('RGBA', im.size); p, q = im.load(), o.load()
    for y in range(im.height):
        for x in range(im.width):
            if p[x, y][3] and ok(x, y): q[x, y] = p[x, y]; p[x, y] = (0, 0, 0, 0)
    return o
def shut(im, box, skin, line=(14, 12, 18)):
    """An eye shut: skin over it, a dark lid line sagging in the middle."""
    d = ImageDraw.Draw(im); x0, y0, x1, y1 = box; d.rectangle((x0, y0, x1, y1), fill=skin + (255,)); m = (y0 + y1) // 2 + 1
    d.line((x0, m - 1, x0 + 1, m), fill=line + (255,)); d.line((x0 + 1, m, x1 - 1, m), fill=line + (255,)); d.line((x1 - 1, m, x1, m - 1), fill=line + (255,))
BOX = (0, 30, 128, 158)
def build(seed=False):
    n = Image.new('RGBA', (360, 210)); n.alpha_composite(hard(raw('nagaDead')), (10, 0)); p = n.load(); at = lambda x, y: p[x + 10, y][:3]
    for box, s in (((33, 54, 39, 59), (30, 47)), ((24, 121, 30, 125), (20, 119)), ((48, 151, 55, 156), (46, 149)), ((127, 160, 132, 164), (138, 160)), ((144, 160, 149, 164), (138, 160)),
                   ((208, 162, 215, 166), (222, 162)), ((268, 155, 276, 161), (282, 158)), ((290, 128, 297, 133), (303, 129))): shut(n, (box[0] + 10, box[1], box[2] + 10, box[3]), at(*s))
    X = lambda f: (lambda x, y: f(x - 10, y))
    head = lift(n, X(lambda x, y: (x < 54 and y < 72) or (x < 44 and y < 80) or (x < 41 and y < 95)))
    o = Image.new('RGBA', n.size); o.alpha_composite(n)
    if seed: o.alpha_composite(about(head, 74, (62, 52)), (2, 0)); return o
    h = Image.new('RGBA', n.size); h.alpha_composite(hard(raw('nagaDrop')), BOX[:2]); lift(h, lambda x, y: not (x < 100 and y < 104)); o = lift(n, lambda x, y: not (x < 100 and y < 104)); o.alpha_composite(h)
    return trim(o)
if __name__ == '__main__':
    if sys.argv[1:] == ['seed']: build(True).crop(BOX).save(f'{HERE}/raw/in-nagaDrop.png'); sys.exit()
    n = build(); n.save(f'{HERE}/cut/naga-dead.png'); print(n.size)
