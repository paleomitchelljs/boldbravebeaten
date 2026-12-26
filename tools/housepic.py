# A town building from one PixelLab picture (create_map_object), its door made to fit a figure (docs/world/ART-REVISION.md V1:
# an opening about 50 px wide and 76 high; a person is drawn about 50 x 80). No scaling: rows and columns of plain wall and plain
# planks are repeated at the lines most alike, so windows, hinges and handles stay single; or a door of its own is set in.
# The specs are assets/world/cities.yaml `pictures`; heights are px up from the picture's foot, columns px from its left
# (after `crop`): {src, crop: [x0, x1], door: [x0, x1], add, doorband: [a, b], wallband: [a, b], tone: [saturation, light],
#   top, wide: [[a, b, n], ...] (n more columns from band a..b of the door, foot to `top`; fewer when negative), newdoor: {door, at: [x, height]},
#   copy: [[x0, x1, h0, h1, to_x0, to_h0, n], ...] (one part of the wall over another; to_h0 when at another height, n times upward), erase: [[x0, y0, x1, y1], ...] (from the top),
#   smear: [[x0, x1, h0, h1, x], ...] (each row in the colour it has at column x, or all in a colour "rrggbb": plain wall over what was there),
#   mend: the same, once the door is in (seams), lift: n, liftband: [a, b], lintel: [x0, x1] (n rows more between the door and what is
#   over it, from a band just above it; `lintel` when it is wider than the door), move: [[x0, x1, h0, h1, x, to_x0, a, b, n], ...]
#   (a window taken away, wall as at column x in its place, and set at to_x0 with n columns fewer from a..b),
#   reach: [x0, x1, h0, h1, a, b, g] (a door on steps let down to the ground: columns x0..x1 from the sill h0 up to h1 run on down to
#   height g, the rows between from its band a..b; `foot: g` then cuts the steps), base: [[x, h], ...] (all below this line goes:
#   a plinth, paving, grass; two points at one column make a step in it), bow: [x0, x1] (a round or many-sided house: `add` follows
#   the curve of the wall's foot between these columns, and what overhangs beyond them is only raised),
#   foot: n (n rows cut from its foot at the end: a step, so the walls stand on the ground), hole: "rrggbb" (the wall's colour, for holes PixelLab left in it)}
# Nothing is cut through, and at least 8 px of wall lies between a door with its frame and any window (the user, 2026-12-26).
# and `doors`, for any building: {src, crop: [x0, x1, h0, h1], rows: [[a, b, n], ...], cols: [[a, b, n], ...] (n lines more from a
#   band, or fewer when negative), clear: [[x0, x1, h0, h1], ...], arch: {half, spring, crown, left, right} (cut to a pointed arch;
#   its moulding's colours from the door out, left and right)}
#   python3 tools/housepic.py PREVIEW.png [name...]      every picture beside a 96 px mark
import sys, os, json, colorsys
from PIL import Image, ImageDraw
def trim(im): return im.crop(im.getbbox())
def solid(im, hole=None):
    """The largest part of the picture, holes in it filled from the left (or with `hole`, a colour): PixelLab leaves strays and pinholes."""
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
                if hole: o[x, y] = tuple(int(hole[k:k + 2], 16) for k in (0, 2, 4)) + (255,); continue
                near = [o[x - d, y] for d in range(1, 12) if x - d >= 0 and o[x - d, y][3] and sum(o[x - d, y][:3]) > 240]; o[x, y] = near[0] if near else o[x - 1, y]
    return trim(out)
def order(diff, N, lo, hi, add):
    """Lines 0..N once `add` more are put in from lines lo..hi (or taken out), where the picture repeats with the least seam."""
    rows = list(range(N)); left = add
    if add < 0: y = min(range(lo, hi + add + 1), key=lambda y: diff(y, y - add)); return rows[:y] + rows[y - add:]
    while left > 0:
        n = hi - lo; most = min(left, n); least = most if most == left else max(1, n // 2)
        # last piece must be exact; earlier ones may be any length that leaves the seam unseen
        _, y, L = min((diff(y, y + L) + (0 if L == left else 2), y, L) for L in range(least, most + 1) for y in range(lo, hi - L + 1))
        i = rows.index(y); rows = rows[:i + L] + list(range(y, y + L)) + rows[i + L:]; left -= L
    return rows
def rowsof(px, H, xs, band, add):
    """Rows from the top, `add` more from the band (heights from the foot), judged on these columns."""
    return order(lambda a, b: sum(abs(px[x, a][k] - px[x, b][k]) for x in xs for k in range(3)) / len(xs), H, H - 1 - band[1], H - 1 - band[0], add)
def widen(im, d0, d1, top, bands):
    """The door (columns d0..d1, foot to `top` high) with more columns from each band [a, b, n], laid over the wall evenly each side."""
    door = im.crop((d0, im.height - top, d1, im.height)); px = door.load(); xs = list(range(door.width)); more = sum(b[2] for b in bands)
    diff = lambda a, b: sum(abs(px[a, y][k] - px[b, y][k]) for y in range(top) for k in range(3)) / top
    for a, b, n in sorted(bands, reverse=True):
        o = order(diff, door.width, a - d0, b - d0, n); xs = xs[:a - d0] + o[a - d0:b - d0 + n] + xs[b - d0:]
    new = Image.new('RGBA', (len(xs), top)); q = new.load()
    for i, x in enumerate(xs):
        for y in range(top): q[i, y] = px[x, y]
    im = im.copy(); y = im.height - top
    if more < 0:                       # a narrower door: the wall beside it goes on, up to the door
        l = -more // 2; r = -more - l
        im.paste(im.crop((d0 - l, y, d0, im.height)), (d0, y)); im.paste(im.crop((d1, y, d1 + r, im.height)), (d1 - r, y)); im.paste(new, (d0 + l, y)); return im
    im.paste(new, (d0 - more // 2, y)); return im
def relaid(im, xs, ys):
    px = im.load(); out = Image.new('RGBA', (len(xs), len(ys))); o = out.load()
    for i, x in enumerate(xs):
        for j, y in enumerate(ys): o[i, j] = px[x, y]
    return out
def doorway(d, root='.'):
    """A door of `doors`, to be set into a wall."""
    im = trim(Image.open(os.path.join(root, d['src'])).convert('RGBA'))
    if 'crop' in d: x0, x1, h0, h1 = d['crop']; im = im.crop((x0, im.height - h1, x1, im.height - h0))
    for a, b, n in d.get('rows', []): im = relaid(im, range(im.width), rowsof(im.load(), im.height, range(im.width), (a, b), n))
    for a, b, n in d.get('cols', []):
        px = im.load(); H = im.height; im = relaid(im, order(lambda p, q: sum(abs(px[p, y][k] - px[q, y][k]) for y in range(H) for k in range(3)) / H, im.width, a, b, n), range(H))
    for x0, x1, h0, h1 in d.get('clear', []): im.paste((0, 0, 0, 0), (x0, im.height - h1, x1, im.height - h0))
    if 'arch' not in d: return im
    A = d['arch']; w, r = A['half'], len(A['left']); rise = A['crown'] - A['spring']; R = (rise * rise + w * w) / (2 * w)
    out = Image.new('RGBA', (2 * (w + r), A['crown'] + r)); o = out.load(); px = im.load(); hx = lambda c: tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
    for x in range(out.width):
        for h in range(out.height):
            u = abs(x + .5 - w - r); v = h + .5 - A['spring']; q = u - w if v <= 0 else ((u + R - w) ** 2 + v * v) ** .5 - R       # px outside the opening
            y = out.height - 1 - h; west = x < w + r
            if q >= r: continue
            if q >= 0: o[x, y] = hx(A['left' if west else 'right'][int(q)]); continue
            c = px[min(im.width - 1, max(0, x - w - r + im.width // 2)), max(0, im.height - 1 - h)]
            shade = .5 if q > (-5 if west else -2) or v > 0 and q > -7 else 1                                # the arch's shadow on the door
            o[x, y] = tuple(int(k * shade) for k in c[:3]) + (255,)
    return out
def picture(spec, doors=None, root='.', patched=True):
    """(picture, the door's middle column). Not `patched`: as given to PixelLab to draw a part of anew."""
    im = Image.open(os.path.join(root, spec['src'])).convert('RGBA'); im = trim(im)
    if 'crop' in spec: im = im.crop((spec['crop'][0], 0, spec['crop'][1], im.height))
    for x0, y0, x1, y1 in spec.get('erase', []): im.paste((0, 0, 0, 0), (x0, y0, x1, y1))
    for x0, x1, h0, h1, to, *more in spec.get('copy', []):
        it = im.crop((x0, im.height - h1, x1, im.height - h0)); at = more[0] if more else h0
        for k in range(more[1] if len(more) > 1 else 1): im.paste(it, (to, im.height - at - (k + 1) * (h1 - h0)))
    if 'base' in spec:
        B = spec['base']; q = im.load()
        for x in range(im.width):
            on = [(a, b) for a, b in zip(B, B[1:]) if a[0] <= x < b[0]]
            if on: (xa, ha), (xb, hb) = on[-1]; cut = round(ha + (hb - ha) * (x - xa) / (xb - xa))
            else: cut = B[0][1] if x < B[0][0] else B[-1][1]
            for y in range(max(0, im.height - cut), im.height): q[x, y] = (0, 0, 0, 0)
    if 'reach' in spec:
        x0, x1, h0, h1, a, b, g = spec['reach']; it = im.crop((x0, im.height - h1, x1, im.height - h0))
        im.paste(relaid(it, range(it.width), rowsof(it.load(), it.height, range(it.width), (a - h0, b - h0), h0 - g)), (x0, im.height - h1))
    w0 = im.width; im = solid(im, spec.get('hole')); W, H = im.size; px = im.load(); d0, d1 = spec['door']; add = spec.get('add', 0)
    if add:
        up = spec.get('lift', 0); l0, l1 = spec.get('lintel', [d0, d1]); wx = [x for x in range(W) if not d0 <= x < d1 and px[x, H - 20][3]]
        dr = rowsof(px, H, range(d0, min(d1, W)), spec['doorband'], add); wr = lr = rowsof(px, H, wx, spec['wallband'], add + up)
        if up:                         # over the door the lift goes in above it, beside it anywhere in the wall
            lb = spec['liftband']; cut = H - lb[0]; over = rowsof(px, H, range(l0, l1), lb, up)[:cut + up]
            lr = over + rowsof(px, H, [x for x in wx if l0 <= x < l1] or wx, [spec['wallband'][0], min(spec['wallband'][1], spec['doorband'][1])], add)[cut:]; dr = over + dr[cut:]
        out = Image.new('RGBA', (W, H + add + up)); o = out.load(); rise = [0] * W
        if 'bow' in spec:              # the wall laid flat, its rows chosen there, and bent back
            b0, b1 = spec['bow']; flat = Image.new('RGBA', (W, H)); f = flat.load()
            for x in range(W):
                if d0 <= x < d1: continue
                rise[x] = next((h for h in range(H) if px[x, H - 1 - h][3]), 0) if b0 <= x < b1 else None
                for h in range(H - (rise[x] or 0)): f[x, H - 1 - h] = px[x, H - 1 - h - (rise[x] or 0)]
            wr = lr = rowsof(f, H, [x for x in range(b0, b1) if not d0 <= x < d1], spec['wallband'], add + up)
        for x in range(W):
            rows = dr if d0 <= x < d1 else lr if l0 <= x < l1 else wr
            for y in range(H + add + up):
                r = rise[x]
                if r is None: v = y                                          # overhang: raised whole
                elif not r: v = rows[y]
                else: v = y - add - up if y + r >= H + add + up else rows[y + r] - r   # (below the foot there is nothing)
                if 0 <= v < H: o[x, y] = px[x, v]
        im = out
    def smear(im, bits):
        px = im.load()
        for x0, x1, h0, h1, c in bits:
            for y in range(im.height - h1, im.height - h0):
                k = px[c, y] if isinstance(c, int) else tuple(int(c[k:k + 2], 16) for k in (0, 2, 4)) + (255,)
                for x in range(x0, x1): px[x, y] = k
    smear(im, spec.get('smear', []))
    for x0, x1, h0, h1, c, to, a, b, n in spec.get('move', []):
        it = im.crop((x0, im.height - h1, x1, im.height - h0)); q = it.load(); smear(im, [[x0, x1, h0, h1, c]])
        it = relaid(it, order(lambda u, v: sum(abs(q[u, y][k] - q[v, y][k]) for y in range(it.height) for k in range(3)), it.width, a - x0, b - x0, -n), range(it.height))
        im.paste(it, (to, im.height - h1))
    if 'wide' in spec: im = widen(im, d0, d1, spec['top'] + add, spec['wide'])
    if patched and 'newdoor' in spec:
        n = spec['newdoor']; q = doorway(doors[n['door']], root); im.alpha_composite(q, (n['at'][0] - q.width // 2, im.height - n['at'][1] - q.height))
    if patched: smear(im, spec.get('mend', []))
    if 'tone' in spec and patched:
        p = im.load(); s, l = spec['tone']; memo = {}
        for y in range(im.height):
            for x in range(im.width):
                c = p[x, y]
                if not c[3]: continue
                if c not in memo: h, li, sa = colorsys.rgb_to_hls(*[v / 255 for v in c[:3]]); memo[c] = tuple(int(v * 255) for v in colorsys.hls_to_rgb(h, min(1, li * l), sa * s)) + (255,)
                p[x, y] = memo[c]
    if spec.get('foot'): im = im.crop((0, 0, im.width, im.height - spec['foot'])); im = im.crop(im.getbbox())
    return im, (d0 + d1) // 2
if __name__ == '__main__':
    P = json.loads(os.popen("node -e \"require('./tests/load.js');const c=BBB.Yaml.parse(require('fs').readFileSync('assets/world/cities.yaml','utf8'));console.log(JSON.stringify([c.pictures,c.doors]))\"").read()); P, D = P; ns = sys.argv[2:] or list(P)
    o = Image.new('RGBA', (1990, 1300), (112, 128, 70, 255)); d = ImageDraw.Draw(o); x = 8; y = 420
    for n in ns:
        im, c = picture(P[n], D)
        if x + im.width > 1980: x = 8; y += 430
        o.alpha_composite(im, (x, max(0, y - im.height))); d.rectangle((x + im.width + 3, y - 96, x + im.width + 5, y), fill=(255, 0, 0)); d.line((x + c, y, x + c, y + 6), fill=(255, 0, 0)); d.text((x, y + 2), f'{n} {im.width}x{im.height}', fill=(255, 255, 255)); x += im.width + 16
    o.save(sys.argv[1])
