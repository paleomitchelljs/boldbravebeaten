# Compositing helpers for the Vox Machina scenes. Everything is native pixels; nothing is resized but by `shrink` (and turned by `turn`).
import os, math
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
def load(p): return Image.open(p if os.path.isabs(p) else os.path.join(ROOT, p)).convert('RGBA')
def raw(n): return load(os.path.join(HERE, 'raw', n + '.png'))
def hero(n, d='south'): return trim(load(f'assets/voxmachina/sprites/{n}/Idle/rotations/{d}.png'))
def game(folder, rest): return trim(load(f'art/characters/pixellab/{folder}/{rest}.png'))
def trim(im): b = im.getbbox(); return im.crop(b) if b else im
def flip(im): return im.transpose(Image.FLIP_LEFT_RIGHT)
def hard(im, t=128): im = im.copy(); im.putalpha(im.getchannel('A').point(lambda a: 255 if a >= t else 0)); return im
def keyed(im, tol=60, bg=None):
    """A flat background to clear, by flood from the edges, then any enclosed pocket of the same colour."""
    im = im.convert('RGBA'); w, h = im.size; p = im.load(); bg = bg or p[0, 0]
    near = lambda c, t: abs(c[0] - bg[0]) + abs(c[1] - bg[1]) + abs(c[2] - bg[2]) <= t
    todo = [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]; seen = set()
    while todo:
        x, y = todo.pop()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h) or not near(p[x, y], tol): continue
        seen.add((x, y)); todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    for y in range(h):
        for x in range(w):
            if (x, y) in seen or near(p[x, y], tol // 3): p[x, y] = (0, 0, 0, 0)
    return im
def parts(im, least=60, join=2):
    """The separate drawings on a clear sheet, top to bottom, left to right."""
    a = im.getchannel('A').filter(ImageFilter.MaxFilter(join * 2 + 1)); w, h = im.size; q = a.load(); seen = [[0] * w for _ in range(h)]; out = []
    for y in range(h):
        for x in range(w):
            if q[x, y] and not seen[y][x]:
                st = [(x, y)]; seen[y][x] = 1; xs = [x, x]; ys = [y, y]; n = 0
                while st:
                    i, j = st.pop(); n += 1; xs = [min(xs[0], i), max(xs[1], i)]; ys = [min(ys[0], j), max(ys[1], j)]
                    for u, v in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                        if 0 <= u < w and 0 <= v < h and q[u, v] and not seen[v][u]: seen[v][u] = 1; st.append((u, v))
                if n >= least: out.append((xs[0], ys[0], xs[1] + 1, ys[1] + 1))
    return out
def shrink(im, k):
    """Smaller, kept crisp: area average, colours snapped to its own palette, a dark outline redrawn."""
    w, h = max(1, round(im.width * k)), max(1, round(im.height * k))
    pm = Image.new('RGBA', im.size); pm = Image.composite(im, pm, im.getchannel('A'))
    s = im.resize((w, h), Image.LANCZOS); rgb = ImageEnhance.Contrast(ImageEnhance.Sharpness(s.convert('RGB')).enhance(1.6)).enhance(1.05)
    pal = im.convert('RGB').quantize(48, method=Image.MEDIANCUT, dither=0); rgb = rgb.quantize(palette=pal, dither=0).convert('RGBA')
    rgb.putalpha(s.getchannel('A').point(lambda a: 255 if a > 110 else 0)); return outline(rgb)
def outline(im, c=(10, 8, 12)):
    a = im.getchannel('A'); inner = a.filter(ImageFilter.MinFilter(3)); edge = ImageChops.subtract(a, inner)
    dark = Image.new('RGBA', im.size, c + (255,)); m = edge.point(lambda v: 190 if v else 0); o = Image.composite(dark, im, m); o.putalpha(a); return o
def turn(im, deg):
    """A turn that keeps pixels hard: up four times, turned, sampled back."""
    b = im.resize((im.width * 4, im.height * 4), 0).rotate(deg, Image.NEAREST, expand=True); return trim(hard(b.resize((b.width // 4, b.height // 4), 0)))

# ---- scenes ----
import random, colorsys
import numpy as np
def cut(n): return load(os.path.join(HERE, 'cut', n + '.png'))
def x2(im): return im.resize((im.width * 2, im.height * 2), 0)
def coarse(im):
    """The same size on doubled pixels."""
    s = im.resize((im.width // 2, im.height // 2), Image.LANCZOS); s.putalpha(s.getchannel('A').point(lambda a: 255 if a > 110 else 0)); return s.resize(im.size, 0)
def lit(im, m):
    a = np.asarray(im).astype(float); a[..., :3] = np.clip(a[..., :3] * np.array(m), 0, 255); return Image.fromarray(a.astype('uint8'), 'RGBA')
def recolour(im, moves):
    """moves: (hue lo, hue hi, least sat, new hue, sat x, value x), in degrees. Skin (pale) is left alone."""
    p = im.copy(); q = p.load()
    for y in range(p.height):
        for x in range(p.width):
            r, g, b, a = q[x, y]
            if not a: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            for lo, hi, ls, nh, ks, kv in moves:
                if lo <= h * 360 < hi and s >= ls and not (h * 360 < 40 and v > .78 and s < .72):
                    q[x, y] = tuple(int(255 * c) for c in colorsys.hsv_to_rgb(nh / 360, min(1, s * ks), min(1, v * kv))) + (a,); break
    return p
TUNIC = (85, 175, .2); HAIR = (12, 34, .62)
def dress(im, tunic=None, hair=None, cape=None):
    m = []
    if tunic: m.append(TUNIC + tunic)
    if hair: m.append(HAIR + hair)
    if cape: m.append((315, 360, .3) + cape)
    return recolour(im, m)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32
def stepped(v, n):
    h, w = v.shape; return np.clip(np.floor(v * n + (np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w] - .5) * .55 + .5) / n, 0, 1)
class Scene:
    def __init__(s, bg, crop=None, light=(1, 1, 1), close=False):
        """close: the figures are doubled, so the backdrop goes on the same doubled pixels."""
        s.im = (raw(bg) if isinstance(bg, str) else bg).copy(); s.im = s.im.crop(crop) if crop else s.im; s.im = coarse(s.im) if close else s.im; s.light = light; s.w, s.h = s.im.size
    def over(s, layer, at=(0, 0)):
        t = Image.new('RGBA', s.im.size); t.paste(layer, at); s.im = Image.alpha_composite(s.im, t); return s
    def shadow(s, x, y, w, k=.45):
        g = Image.new('RGBA', s.im.size); d = ImageDraw.Draw(g); h = max(4, w * .26)
        d.ellipse((x - w / 2, y - h * .62, x + w / 2, y + h * .38), fill=(4, 4, 10, int(255 * k))); s.im = Image.alpha_composite(s.im, g); return s
    def put(s, im, x, y, light=None, shade=True, m=False, w=None):
        """x: the middle, y: the feet."""
        if m: im = flip(im)
        l = light or s.light; im = lit(im, l) if l != (1, 1, 1) else im
        if shade: s.shadow(x, y, w or im.width * .72)
        return s.over(im, (round(x - im.width / 2), round(y - im.height)))
    def cast(s, im, x, y, k=.5, tall=.7, lean=0):
        """A long shadow toward the viewer: the light is behind."""
        a = im.getchannel('A').transpose(Image.FLIP_TOP_BOTTOM); a = a.resize((im.width, max(1, int(im.height * tall))), 0)
        if lean: a = a.transform((a.width + abs(int(lean * a.height)), a.height), Image.AFFINE, (1, -lean, 0 if lean > 0 else lean * a.height, 0, 1, 0))
        sh = Image.new('RGBA', a.size, (4, 2, 8, 0)); sh.putalpha(a.point(lambda v: int(v * k))); return s.over(sh, (round(x - im.width / 2), round(y - 4)))
    def glow(s, x, y, r, c, k=.5, steps=5, squash=1):
        """Light in rings like the backdrops', the rings dithered into each other."""
        yy, xx = np.mgrid[0:s.h, 0:s.w]; v = np.clip(1 - np.sqrt((xx - x) ** 2 + ((yy - y) / squash) ** 2) / r, 0, 1); v = stepped(v, steps) * k
        a = np.asarray(s.im).astype(float); a[..., :3] = 255 - (255 - a[..., :3]) * (1 - v[..., None] * np.array(c) / 255); s.im = Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA'); return s
    def mood(s, m): s.im = lit(s.im, m); return s
    def edge(s, k=.45):
        yy, xx = np.mgrid[0:s.h, 0:s.w]; d = np.sqrt((xx / s.w - .5) ** 2 + (yy / s.h - .5) ** 2) / .707; v = np.clip((d - .62) / .38, 0, 1) ** 1.3 * k
        a = np.asarray(s.im).astype(float); a[..., :3] *= (1 - v)[..., None]; s.im = Image.fromarray(a.astype('uint8'), 'RGBA'); return s
    def bolt(s, pts, c=(150, 200, 255), seed=1, w=2, jag=7, forks=2):
        r = random.Random(seed); g = Image.new('RGBA', s.im.size); d = ImageDraw.Draw(g)
        def run(a, b, jag, w, fork):
            n = max(2, int(math.dist(a, b) / 9)); q = [a]
            for i in range(1, n): t = i / n; q.append((a[0] + (b[0] - a[0]) * t + r.uniform(-jag, jag), a[1] + (b[1] - a[1]) * t + r.uniform(-jag, jag)))
            q.append(b); d.line(q, fill=c + (110,), width=w + 4); d.line(q, fill=c + (255,), width=w + 1); d.line(q, fill=(255, 255, 255, 255), width=max(1, w - 1))
            for _ in range(fork): i = r.randrange(len(q) - 1); p = q[i]; an = r.uniform(0, 6.28); run(p, (p[0] + 26 * math.cos(an), p[1] + 26 * math.sin(an)), jag * .6, 1, 0)
        for a, b in zip(pts, pts[1:]): run(a, b, jag, w, forks)
        s.im = Image.alpha_composite(s.im, g); return s
    def mist(s, dens, c=(176, 184, 204), k=.8, levels=6, seed=1, size=46):
        """Drifting fog. dens(u, v) in 0..1 says how thick, u and v being 0..1 across and down."""
        q = np.random.default_rng(seed); n = np.zeros((s.h, s.w)); amp, tot = 1, 0
        for o in range(4):
            z = max(4, size >> o); g = Image.fromarray((q.random((s.h // z + 3, s.w // (z * 2) + 3)) * 255).astype('uint8')); n += amp * np.asarray(g.resize((s.w, s.h), Image.BICUBIC)) / 255; tot += amp; amp *= .5
        vv, uu = np.mgrid[0:s.h, 0:s.w]; d = np.broadcast_to(dens(uu / s.w, vv / s.h), n.shape); v = stepped(np.clip(d * 1.25 + (n / tot - .5) * 1.5 * (d > 0), 0, 1), levels) * k
        a = np.asarray(s.im).astype(float); a[..., :3] = a[..., :3] * (1 - v[..., None]) + np.array(c) * v[..., None]; s.im = Image.fromarray(a.astype('uint8'), 'RGBA'); return s
    def dust(s, y0, k=.4, c=(132, 124, 126), seed=5): return s.mist(lambda u, v: np.clip((v - y0) / (1 - y0), 0, 1) * .75, c, k, seed=seed)
    def lines(s, segs, c=(255, 255, 255), w=2, a=230):
        g = Image.new('RGBA', s.im.size); d = ImageDraw.Draw(g)
        for q in segs: d.line(q, fill=c + (a,), width=w)
        s.im = Image.alpha_composite(s.im, g); return s
    def arc(s, box, a0, a1, c=(255, 255, 255), w=2, a=220):
        g = Image.new('RGBA', s.im.size); ImageDraw.Draw(g).arc(box, a0, a1, fill=c + (a,), width=w); s.im = Image.alpha_composite(s.im, g); return s
    def specks(s, x, y, r, n, cs, seed=3, size=(1, 3), up=0):
        q = random.Random(seed); d = ImageDraw.Draw(s.im)
        for _ in range(n):
            t, k = q.uniform(0, 6.28), r * q.random() ** .5; z = q.randint(*size); i, j = int(x + k * math.cos(t)), int(y + k * math.sin(t) - up * q.random()); d.rectangle((i, j, i + z - 1, j + z - 1), fill=q.choice(cs))
        return s
    def crop(s, box): s.im = s.im.crop(box); s.w, s.h = s.im.size; return s
    def notes(s, pts, c=(255, 240, 190), k=1):
        d = ImageDraw.Draw(s.im)
        for x, y in pts: d.ellipse((x - 3 * k, y + 6 * k, x + k, y + 9 * k), fill=c); d.line((x + k, y + 7 * k, x + k, y - 3 * k), fill=c, width=k); d.line((x + k, y - 3 * k, x + 5 * k, y - k), fill=c, width=k)
        return s
    def save(s, num, scale):
        os.makedirs(os.path.join(HERE, 'art'), exist_ok=True); s.im.convert('RGB').resize((s.w * scale, s.h * scale), 0).save(os.path.join(HERE, 'art', f'{num}.png'), optimize=True); print(num, s.w * scale, s.h * scale)
