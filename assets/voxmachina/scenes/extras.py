# Everyone but the heroes, on the heroes' pixel grid and simpler than them: dwarves (dwA, dwB, dwC), the game's own ogre
# (art/characters/pixellab/Ogre: frames of its smash, death and stagger) and small animals (gBeasts), doubled with clean edges. Also Scanlan's poses.
#   python3 assets/voxmachina/scenes/extras.py    -> cut/x-NAME.png
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT = os.path.join(HERE, 'cut')
def solid(im, t=200): im = im.copy(); im.putalpha(im.getchannel('A').point(lambda a: 255 if a >= t else 0)); return im
def cell(sheet, cw, ch, i, j): return solid(raw(sheet).crop((cw * i, ch * j, cw * (i + 1), ch * (j + 1))))
def epx(im):
    """Doubled with clean edges (Scale2x)."""
    p = np.asarray(im).astype(int); h, w, _ = p.shape; g = np.pad(p, ((1, 1), (1, 1), (0, 0))); o = np.repeat(np.repeat(p, 2, 0), 2, 1)
    U, D, L, R = g[:-2, 1:-1], g[2:, 1:-1], g[1:-1, :-2], g[1:-1, 2:]; e = lambda a, b: (a == b).all(-1)
    for (dy, dx, a, b, c, d) in ((0, 0, L, U, D, R), (0, 1, U, R, L, D), (1, 0, D, L, R, U), (1, 1, R, D, U, L)):
        m = e(a, b) & ~e(a, c) & ~e(b, d); t = o[dy::2, dx::2]; t[m] = a[m]
    return Image.fromarray(o.astype('uint8'), 'RGBA')
def small(im, k):
    """Smaller, soft inside and hard at the edge: keeps a two-dot eye."""
    return solid(im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS), 110)
def dye(im, lo, hi, least, to, box=None):
    """Hues lo..hi of at least this saturation become to = (hue, saturation x, value x)."""
    q = im.copy(); p = q.load(); box = box or (0, 0, im.width, im.height)
    for y in range(box[1], min(box[3], im.height)):
        for x in range(box[0], min(box[2], im.width)):
            r, g, b, a = p[x, y]
            if a:
                h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                if lo <= h * 360 < hi and s >= least: p[x, y] = tuple(int(255 * c) for c in colorsys.hsv_to_rgb(to[0] / 360, min(1, s * to[1]), min(1, v * to[2]))) + (a,)
    return q
def alone(im, share=.2):
    """The figure without the loose marks beside it: only its touching pixels (and any other big piece)."""
    p = im.load(); seen = set(); found = []
    for y in range(im.height):
        for x in range(im.width):
            if p[x, y][3] and (x, y) not in seen:
                st = [(x, y)]; seen.add((x, y)); c = []
                while st:
                    i, j = st.pop(); c.append((i, j))
                    for u in (i - 1, i, i + 1):
                        for v in (j - 1, j, j + 1):
                            if 0 <= u < im.width and 0 <= v < im.height and p[u, v][3] and (u, v) not in seen: seen.add((u, v)); st.append((u, v))
                found.append(c)
    o = Image.new('RGBA', im.size); q = o.load(); top = max(map(len, found))
    for c in found:
        if len(c) >= share * top:
            for x, y in c: q[x, y] = p[x, y]
    return trim(o)
def unshade(im):
    """A sheet's flat grey floor shadow off the feet."""
    im = im.copy(); p = im.load(); b = im.getbbox()
    for y in range(b[3] - 7, b[3]):
        for x in range(im.width):
            r, g, bl, a = p[x, y]
            if a and 78 <= r <= 96 and max(r, g, bl) - min(r, g, bl) <= 3: p[x, y] = (0, 0, 0, 0)
    return im
def beard(im, c, box):
    """Grey hair and beard in box take the colour c, light and dark kept."""
    im = im.copy(); p = im.load()
    for y in range(box[1], min(box[3], im.height)):
        for x in range(box[0], min(box[2], im.width)):
            r, g, b, a = p[x, y]; hi, lo = max(r, g, b), min(r, g, b)
            if a and hi > 60 and hi - lo < 36 and hi < 215: p[x, y] = tuple(min(255, int(k * hi / 165)) for k in c) + (a,)
    return im
if __name__ == '__main__':
    S = lambda n, im: im.save(f'{OUT}/x-{n}.png')
    A = solid(raw('dwA')); bs = sorted(parts(A, 300, 0), key=lambda b: (b[1] // 60, b[0])); a = [small(A.crop(b), .72) for b in bs]
    head = lambda i, *w: dye(dye(i, *w, (0, 0, i.width, 21)), *w, (9, 21, i.width - 9, 34)); half = lambda i: (0, 0, i.width, round(i.height * .5))
    g = head(a[2], 80, 160, .15, (24, 1.2, .8))                                       # the green one's hair and beard
    grey = a[3]; hd = lambda i, c: beard(i, c, (7, 0, 32, 34))
    for n, im in {'mug0': a[0], 'mug1': a[1], 'mug2': head(a[6], 8, 30, .7, (42, .9, 1.7)), 'mug3': dye(a[1], 30, 50, .6, (210, .6, .8)), 'stand': g,
                  'cheer0': grey, 'cheer1': hd(dye(grey, 190, 230, .2, (20, 1.4, .8)), (52, 40, 36)), 'cheer2': hd(dye(grey, 190, 230, .2, (95, .9, .8)), (168, 74, 40)), 'cheer3': hd(dye(grey, 190, 230, .2, (42, 1.4, .95)), (112, 74, 48)),
                  'reach0': a[4], 'reach1': flip(a[5]), 'reach2': dye(a[4], 190, 230, .2, (12, 1.3, .9)), 'reach3': dye(flip(a[5]), 190, 230, .2, (95, .9, .8)),
                  'back0': a[7], 'back1': a[8], 'back2': dye(a[8], 80, 160, .15, (210, .9, .9)), 'back3': dye(dye(a[7], 5, 30, .6, (28, .7, .5)), 5, 30, .6, (28, 1, 1)), 'back4': dye(a[7], 5, 30, .6, (42, .9, 1.7), half(a[7]))}.items(): S(n, im)
    for k, n in enumerate(('arms', 'cup', 'chin', 'laugh', 'side', 'grip', 'swat', 'sleep')): S('balgus-' + n, alone(unshade(cell('dwB', 64, 64, k % 4, k // 4))))
    for k, n in enumerate(('guard0', 'guard1', 'jepson', 'adra', 'nostoc', 'run0', 'run1', 'limp', 'teller', 'friend', 'carver', 'minerback')): S(n, alone(cell('dwC', 64, 64, k % 4, k // 4)))
    im = cut('x-adra'); p = im.load()                                                                 # the sheet gave her a beard
    for y in range(14, 27):
        for x in range(11, 28):
            r, g, b, _ = p[x, y]
            if r > 90 and r > g * 1.9 and (y < 21 or 13 < x < 26): p[x, y] = ((240, 178, 148) if y < 25 else (206, 140, 116)) + (255,)
    S('adra', im)
    for n, f in (('club', 'Strike/south/frame_003'), ('reel', 'Death/south/frame_005'), ('hurt', 'Hurt/west/frame_006')): S('ogre-' + n, epx(game('Ogre', 'Idle/animations/' + f)))
    S('bear', epx(alone(cell('gBeasts', 128, 96, 0, 0)))); S('eagle', epx(alone(cell('gBeasts', 128, 96, 1, 0))))
    for k, n in enumerate(('flute', 'sing', 'hold', 'salute', 'wipe', 'left', 'grin', 'worry', 'north', 'north2', 'walk', 'run')): S('scan-' + n, trim(cell('gScanPose', 64, 64, k % 4, k // 4)))
