# A town building from one PixelLab picture (create_map_object), its ground floor raised so its door passes the door rule
# (docs/world/ART-REVISION.md V1: at least 96 px). No scaling: rows of plain wall and plain door planks are repeated, the
# door's columns and the wall's each from their own band, at the two rows most alike, so windows, hinges and handles stay single.
# The specs are assets/world/cities.yaml `pictures`; heights are px up from the picture's foot, columns px from its left
# (after `crop`): {src, crop: [x0, x1], door: [x0, x1], add, doorband: [a, b], wallband: [a, b], tone: [saturation, light],
#   copy: [[x0, x1, h0, h1, to_x0], ...] (one part of the wall over another), erase: [[x0, y0, x1, y1], ...] (from the top)}
#   python3 tools/housepic.py PREVIEW.png [name...]      every picture beside a 96 px mark
import sys, os, json, colorsys
from PIL import Image, ImageDraw
def trim(im): return im.crop(im.getbbox())
def solid(im):
    """The largest part of the picture, holes in it filled from the left: PixelLab leaves strays and pinholes."""
    W, H = im.size; p = im.load(); seen = {}; best = []
    for y0 in range(H):
        for x0 in range(W):
            if p[x0, y0][3] < 128 or (x0, y0) in seen: continue
            q = [(x0, y0)]; seen[(x0, y0)] = 1
            for x, y in q:
                for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= a < W and 0 <= b < H and (a, b) not in seen and p[a, b][3] >= 128: seen[(a, b)] = 1; q.append((a, b))
            if len(q) > len(best): best = q
    keep = set(best); out = Image.new('RGBA', im.size); o = out.load()
    for x, y in best: o[x, y] = p[x, y][:3] + (255,)
    edge = [(x, y) for x in range(W) for y in (0, H - 1) if (x, y) not in keep] + [(x, y) for y in range(H) for x in (0, W - 1) if (x, y) not in keep]
    air = set(edge); q = list(air)
    for x, y in q:
        for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= a < W and 0 <= b < H and (a, b) not in keep and (a, b) not in air: air.add((a, b)); q.append((a, b))
    for y in range(H):
        for x in range(1, W):
            if (x, y) not in keep and (x, y) not in air:       # the wall's own colour: never the dark outline beside the hole
                near = [o[x - d, y] for d in range(1, 12) if x - d >= 0 and o[x - d, y][3] and sum(o[x - d, y][:3]) > 240]; o[x, y] = near[0] if near else o[x - 1, y]
    return trim(out)
def order(px, H, xs, band, add):
    """Rows (from the top) of these columns once `add` more are put in from the band."""
    rows = list(range(H)); lo, hi = H - 1 - band[1], H - 1 - band[0]          # the band, top and bottom row
    diff = lambda a, b: sum(abs(px[x, a][k] - px[x, b][k]) for x in xs for k in range(3))
    left = add
    while left > 0:
        n = hi - lo; most = min(left, n); least = most if most == left else max(1, n // 2)
        # last piece must be exact; earlier ones may be any length that leaves the seam unseen
        _, y, L = min((diff(y, y + L) / len(xs) + (0 if L == left else 2), y, L) for L in range(least, most + 1) for y in range(lo, hi - L + 1))
        i = rows.index(y); rows = rows[:i + L] + list(range(y, y + L)) + rows[i + L:]; left -= L
    return rows
def picture(spec, root='.'):
    """(picture, the door's middle column)"""
    im = Image.open(os.path.join(root, spec['src'])).convert('RGBA'); im = trim(im)
    if 'crop' in spec: im = im.crop((spec['crop'][0], 0, spec['crop'][1], im.height))
    for x0, y0, x1, y1 in spec.get('erase', []): im.paste((0, 0, 0, 0), (x0, y0, x1, y1))
    for x0, x1, h0, h1, to in spec.get('copy', []): im.paste(im.crop((x0, im.height - h1, x1, im.height - h0)), (to, im.height - h1))
    w0 = im.width; im = solid(im); W, H = im.size; px = im.load(); d0, d1 = spec['door']; add = spec.get('add', 0)
    if add:
        dr = order(px, H, range(d0, min(d1, W)), spec['doorband'], add); wx = [x for x in range(W) if not d0 <= x < d1 and px[x, H - 20][3]]
        wr = order(px, H, wx, spec['wallband'], add); out = Image.new('RGBA', (W, H + add)); o = out.load()
        for y in range(H + add):
            for x in range(W): o[x, y] = px[x, (dr if d0 <= x < d1 else wr)[y]]
        im = out
    if 'tone' in spec:
        p = im.load(); s, l = spec['tone']; memo = {}
        for y in range(im.height):
            for x in range(im.width):
                c = p[x, y]
                if not c[3]: continue
                if c not in memo: h, li, sa = colorsys.rgb_to_hls(*[v / 255 for v in c[:3]]); memo[c] = tuple(int(v * 255) for v in colorsys.hls_to_rgb(h, min(1, li * l), sa * s)) + (255,)
                p[x, y] = memo[c]
    return im, (d0 + d1) // 2
if __name__ == '__main__':
    P = json.loads(os.popen("node -e \"require('./tests/load.js');console.log(JSON.stringify(BBB.Yaml.parse(require('fs').readFileSync('assets/world/cities.yaml','utf8')).pictures))\"").read()); ns = sys.argv[2:] or list(P)
    o = Image.new('RGBA', (1990, 1300), (112, 128, 70, 255)); d = ImageDraw.Draw(o); x = 8; y = 420
    for n in ns:
        im, c = picture(P[n])
        if x + im.width > 1980: x = 8; y += 430
        o.alpha_composite(im, (x, max(0, y - im.height))); d.rectangle((x + im.width + 3, y - 96, x + im.width + 5, y), fill=(255, 0, 0)); d.line((x + c, y, x + c, y + 6), fill=(255, 0, 0)); d.text((x, y + 2), f'{n} {im.width}x{im.height}', fill=(255, 255, 255)); x += im.width + 16
    o.save(sys.argv[1])
