# The ground's small things (docs/world/ART-REVISION.md G): PixelLab object packs, muted to the ground they lie on, packed
# into art/worldtiles/w1/ov/things.png with soft tint patches, and laid on the grounds assets/wip/rev/decor.json lists:
#   {packs: {name: {dir, ground: the sheet whose fill it is muted to, mix, sat}},
#    sets: {name: {small: [[pack, frame], ...], big: [...], density, clump, bigDensity}}, grounds: {terrain: set or null}}
# Each ground gets three layers: tint patches, small things in clumps, and big ones rarely, wide apart. A ground of `null`
# gets none (one that would take another's through `like`). Rewrites those grounds' `decor` in data/tilesets.yaml (w1).
#   python3 tools/decorsheet.py
import json, math, os, random, re, colorsys
from PIL import Image
D = 'art/worldtiles/w1/'; spec = json.load(open('assets/wip/rev/decor.json')); OUT = 'ov/things.png'
def mean(im):
    im = im.convert('RGBA'); p = [q for y in range(im.height) for x in range(im.width) if (q := im.getpixel((x, y)))[3]]; return [sum(q[i] for q in p) / len(p) for i in range(3)]
def mute(im, g, mix, sat):
    im = im.convert('RGBA'); p = im.load()
    for y in range(im.height):
        for x in range(im.width):
            c = p[x, y]
            if c[3] < 128: p[x, y] = (0, 0, 0, 0); continue
            h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in c[:3]]); r = colorsys.hls_to_rgb(h, l, s * sat)
            p[x, y] = tuple(int(r[i] * 255 * (1 - mix) + g[i] * mix) for i in range(3)) + (255,)
    return im.crop(im.getbbox())
def tint(rng, rgb, top):
    W, H = 72, 52; im = Image.new('RGBA', (W, H)); p = im.load(); ph = [rng.random() * 6.28 for _ in range(3)]
    for y in range(H):
        for x in range(W):
            a = math.atan2((y - H / 2) / H, (x - W / 2) / W); r = math.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2)) / (0.8 + 0.1 * math.sin(2 * a + ph[0]) + 0.08 * math.sin(3 * a + ph[1]))
            step = 3 if r < 0.45 else 2 if r < 0.7 else 1 if r < 0.95 else 0        # three flat steps, as pixel art shades
            if step: p[x, y] = rgb + (top * step // 3,)
    return im
rng = random.Random(7); imgs = {('tint', i): tint(rng, c, a) for i, (c, a) in enumerate([((20, 14, 8), 34), ((20, 14, 8), 26), ((255, 244, 214), 22)])}
for s in spec['sets'].values():
    for k in s['small'] + s['big']:
        pk = spec['packs'][k[0]]; k = tuple(k)
        if k in imgs: continue
        g = mean(Image.open(D + pk['ground']).convert('RGBA').crop((0, 192, 64, 256)))
        imgs[k] = mute(Image.open(f"{pk['dir']}/{k[1]}.png"), g, pk.get('mix', 0.18), pk.get('sat', 0.85))
W = 768; x = y = rh = 0; at = {}
for k, im in imgs.items():
    if x + im.width > W: x = 0; y += rh + 2; rh = 0
    at[k] = (x, y); x += im.width + 2; rh = max(rh, im.height)
sheet = Image.new('RGBA', (W, y + rh))
for k, im in imgs.items(): sheet.paste(im, at[k])
sheet.save(D + OUT)
P = lambda ks: '[' + ', '.join(f'[{OUT}, {at[k][0]}, {at[k][1]}, {imgs[k].width}, {imgs[k].height}]' for k in ks) + ']'
def layers(s):
    s = spec['sets'][s]; t = lambda q: [tuple(k) for k in q]
    out = [f"{{density: 0.5, clump: 6, spread: 24, flip: true, pieces: {P([('tint', i) for i in range(3)])}}}"]
    if s['small']: out.append(f"{{density: {s.get('density', 0.35)}, clump: {s.get('clump', 5)}, spread: 14, flip: true, pieces: {P(t(s['small']))}}}")
    if s['big']: out.append(f"{{density: {s.get('bigDensity', 0.03)}, spread: 10, flip: true, pieces: {P(t(s['big']))}}}")
    return '[' + ', '.join(out) + ']'
def cutflow(l):
    """The line without its `decor: ...` value."""
    i = l.find('decor: ')
    if i < 0: return l
    j = i + 7; n = 0
    while True:
        if l[j] in '[{': n += 1
        if l[j] in ']}':
            n -= 1
            if n == 0: break
        j += 1
    j += 1
    if l[j:j + 2] == ', ': j += 2
    elif l[i - 2:i] == ', ': i -= 2
    return l[:i] + l[j:]
f = 'data/tilesets.yaml'; L = open(f).read().split('\n'); i = L.index('w1:') + 1; todo = dict(spec['grounds']); out = L[:i]
while i < len(L) and not re.match(r'\w', L[i]):
    m = re.match(r'    ([\w-]+):(.*)', L[i])
    if m and m[1] in todo:
        s = todo.pop(m[1]); d = 'decor: ' + (layers(s) if s else '[]'); assert m[2].strip().startswith('{'), m[1] + ' is not on one line'
        l = cutflow(L[i]); k = l.index('{') + 1; out.append(l[:k] + d + (', ' if l[k] != '}' else '') + l[k:])
    else: out.append(L[i])
    i += 1
assert not todo, f'no such ground: {list(todo)}'
open(f, 'w').write('\n'.join(out + L[i:])); print(len(imgs), 'pieces,', sheet.size, len(spec['grounds']), 'grounds')
