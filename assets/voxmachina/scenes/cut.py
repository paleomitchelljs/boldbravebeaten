# Cuts the raw sheets into named pieces: cut/NAME.png at the sheet's own size (close-ups), cut/s-NAME.png at the heroes' scale.
#   python3 assets/voxmachina/scenes/cut.py
import sys, colorsys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT = os.path.join(HERE, 'cut'); os.makedirs(OUT, exist_ok=True)
def clean(im, bg, low=.80):
    """The biggest drawing alone, without the sheet's floor shadow."""
    H = colorsys.rgb_to_hsv(*[c / 255 for c in bg[:3]])[0]; p = im.load(); w, h = im.size
    for y in range(int(h * low), h):
        for x in range(w):
            r, g, b, a = p[x, y]
            if a:
                q = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                if min(abs(q[0] - H), 1 - abs(q[0] - H)) < .045 and q[1] > .45: p[x, y] = (0, 0, 0, 0)
    a = im.getchannel('A').load(); seen = set(); best = []
    for y in range(h):
        for x in range(w):
            if a[x, y] and (x, y) not in seen:
                st = [(x, y)]; seen.add((x, y)); c = []
                while st:
                    i, j = st.pop(); c.append((i, j))
                    for u in (i - 1, i, i + 1):
                        for v in (j - 1, j, j + 1):
                            if 0 <= u < w and 0 <= v < h and a[u, v] and (u, v) not in seen: seen.add((u, v)); st.append((u, v))
                if len(c) > len(best): best = c
    o = Image.new('RGBA', im.size); q = o.load()
    for x, y in best: q[x, y] = p[x, y]
    return trim(o)
def main(im, share=.04):
    """A pose without the stray specks of its neighbours."""
    bs = parts(im, 1, 0); area = lambda b: sum(1 for v in im.getchannel('A').crop(b).tobytes() if v); n = [area(b) for b in bs]; o = Image.new('RGBA', im.size)
    for b, k in zip(bs, n):
        if k >= share * max(n): o.alpha_composite(im.crop(b), b[:2])
    return trim(o)
def save(n, im, small=None):
    im.save(f'{OUT}/{n}.png')
    if small: shrink(im, small / im.height).save(f'{OUT}/s-{n}.png')
def sheet(name, tol, boxes):
    im = raw(name); bg = im.getpixel((0, 0)); k = keyed(im, tol)
    for n, (box, small) in boxes.items(): save(n, clean(k.crop(box), bg, .3 if name == 'props' and n != 'mouse' else .8), small)
c4 = lambda i, y0, y1: (128 * i, y0, 128 * i + 128, y1)
if __name__ == '__main__':
    sheet('dwarves', 110, {**{f'stare{i}': (c4(i, 8, 172), 61) for i in range(4)}, 'cheer0': ((3, 172, 131, 334), 64), 'cheer1': ((131, 172, 259, 334), 64), 'cheer2': ((259, 172, 385, 334), 64), 'cheer3': ((385, 172, 512, 334), 64),
        'guard0': ((5, 334, 128, 500), 66), 'guard1': ((134, 334, 254, 500), 66), 'miner0': ((268, 340, 392, 500), 60), 'adra': ((394, 340, 504, 500), 59)})
    t = lambda i, j: (170 * i, 170 * j, 170 * i + 171, 170 * j + 171)
    sheet('named', 90, {'balgus-sleep': (t(0, 0), 56), 'balgus-arms': (t(1, 0), 66), 'balgus-cup': (t(2, 0), 66), 'balgus-fist': (t(0, 1), 66), 'balgus-laugh': (t(1, 1), 64), 'balgus-chin': (t(2, 1), 66), 'teller': (t(0, 2), 62), 'nostoc': (t(1, 2), 74), 'jepson': (t(2, 2), 64)})
    sheet('monsters', 90, {'ogre-club': ((10, 5, 250, 246), 150), 'ogre-reel': ((280, 5, 500, 246), 132), 'cartwheel': ((10, 262, 250, 500), 150), 'eagle': ((255, 262, 505, 500), 80)})
    sheet('props', 90, {'table': ((0, 8, 512, 165), 48), 'barrel-bow': ((0, 165, 131, 380), 52), 'barrel-flowers': ((136, 165, 272, 380), 54), 'gold': ((272, 262, 396, 380), 40), 'bell': ((385, 165, 512, 380), 92), 'teeth': ((8, 392, 128, 502), 30), 'eye': ((132, 400, 224, 502), 24), 'goblet': ((232, 384, 326, 505), 30), 'mouse': ((330, 392, 412, 505), 16), 'cup': ((412, 378, 512, 505), 24)})
    sheet('dwarves2', 90, {**{f'back{i}': ((2 + 100 * i, 14, 116 + 100 * i, 182), 62) for i in range(4)}, 'back4': ((408, 14, 508, 182), 62), 'look': ((8, 190, 108, 360), 62), 'poke0': ((108, 190, 204, 360), 62), 'poke1': ((205, 190, 304, 360), 62), 'laugh': ((316, 190, 408, 360), 62), 'lean': ((412, 190, 502, 360), 62),
        'run0': ((14, 364, 128, 500), 54), 'run1': ((144, 364, 262, 500), 54), 'limp': ((282, 364, 390, 500), 56), 'carver': ((402, 364, 500, 500), 56)})
    # poses: cut by cell, already clear
    P = {'poseA': (128, 128, ['vax-joy', 'vex-hair', 'key-snatch', 'percy-fire']), 'poseB': (128, 128, ['vex-draw', 'vax-lunge', 'vax-reach', 'vex-run']), 'poseC': (64, 64, ['scan-flute', 'scan-sing', 'scan-ugh', 'scan-salute', 'scan-hope', 'scan-show']),
         'poseD': (128, 128, ['key-cast', 'key-bend', 'percy-point', 'percy-hand']), 'poseE': (128, 176, ['grog-stoop', 'grog-swing']), 'poseG': (128, 176, ['grog-jam', 'grog-barrel']), 'poseF': (84, 128, ['vex-wink', 'vex-cup', 'vex-shock', 'vex-bend', 'vax-bored', 'vax-point']),
         'bigA': (128, 176, ['B-vex-wink', 'B-vax-bored']), 'bigB': (128, 200, ['B-key-snatch', 'B-vex-smile']), 'bigC': (256, 184, ['B-wrist']), 'bigD': (256, 256, ['B-grog']), 'bigE': (0, 176, ['B-vex-mouse', 'B-scan-wipe', 'B-scan-flute']), 'bigF': (208, 144, ['B-pat']), 'close': (256, 240, ['C-vex-mouse']), 'naga': (204, 320, ['naga']), 'bigG': (0, 224, ['B-jam', 'B-vex-shock']), 'bigP': (256, 216, ['B-percy-fire']), 'fixSack': (192, 224, ['F-sack']), 'fixBarrel': (208, 256, ['F-barrel']), 'fixArrow': (208, 196, ['F-arrow']), 'fixCatch': (160, 112, ['F-catch']), 'fixPat': (192, 136, ['F-pat'])}
    for sh, (cw, ch, ns) in P.items():
        im = raw(sh); cols = im.width // cw if cw else 3; edges = {'bigE': [0, 82, 152, 256], 'bigA': [0, 110, 256], 'bigG': [0, 182, 256]}.get(sh)
        for i, n in enumerate(ns):
            box = (edges[i], 0, edges[i + 1], ch) if edges else (cw * (i % cols), ch * (i // cols), cw * (i % cols) + cw, ch * (i // cols) + ch)
            save(n, main(hard(im.crop(box))))

    # --- small repairs by hand ---
    def dab(im, box, bad, c):
        p = im.load()
        for y in range(box[1], box[3]):
            for x in range(box[0], box[2]):
                if p[x, y][3] and bad(p[x, y]): p[x, y] = c + (255,)
    skin = lambda p: not (p[0] > 200 and 140 < p[1] < 225 and p[2] < 190)
    for n, box, s in (('balgus-arms', (65, 8, 76, 21), 66), ('balgus-cup', (76, 7, 91, 27), 66), ('balgus-chin', (70, 6, 83, 19), 66)):
        im = load(f'{OUT}/{n}.png'); dab(im, box, skin, (232, 178, 136)); save(n, im, s)          # a stray cross on his brow
    im = load(f'{OUT}/balgus-sleep.png'); white = lambda p: min(p[:3]) > 150 and max(p[:3]) - min(p[:3]) < 60
    for box in ((58, 32, 74, 46), (74, 28, 92, 44)): dab(im, box, white, (120, 74, 62))                # eyes shut
    save('balgus-sleep', im, 56); p = im.load(); a = im.copy(); q = a.load(); hand = lambda c: c[3] and c[0] > 175 and c[1] > 95
    for y in range(74, a.height):                                                                     # his own table off
        for x in range(a.width):
            if not any(hand(p[u, v]) for u in range(max(0, x - 1), min(a.width, x + 2)) for v in range(max(0, y - 1), min(a.height, y + 2))): q[x, y] = (0, 0, 0, 0)
    bar = a.crop((0, 0, a.width, 96)); main(bar, .02).save(f'{OUT}/balgus-bar.png')
    im = load(f'{OUT}/B-vex-wink.png'); d = ImageDraw.Draw(im)                                      # one eye open
    d.rectangle((38, 32, 43, 33), fill=(255, 255, 255, 255)); d.rectangle((40, 32, 41, 33), fill=(70, 36, 20, 255)); im.save(f'{OUT}/B-vex-wink.png')
    im = load(f'{OUT}/key-cast.png'); p = im.load()                                                 # the flat green discs: light is added in the scene
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, al = p[x, y]
            if al and g > 190 and r < 150 and b < 150 and (x < 18 or x > im.width - 18): p[x, y] = (0, 0, 0, 0)
    trim(im).save(f'{OUT}/key-cast.png')
    # the naga hit: the edit's limp heads on the old body
    h = hard(raw('fixHeads')); p = h.load()
    for y in range(96, h.height):
        for x in range(h.width):
            if 66 < x < 134 or (y > 120 and 53 < x < 145) or (y > 152 and x > 100): p[x, y] = (0, 0, 0, 0)
    b = load(f'{OUT}/naga.png'); o = Image.new('RGBA', (220, 300)); o.alpha_composite(b.crop((0, 128, b.width, b.height)), (18, 132)); o.alpha_composite(h, (9, 42)); trim(o).save(f'{OUT}/naga-hit.png')
    # the goblin on the axe: the edit's goblin, its loose hook off
    h = hard(raw('fixHang')).crop((30, 36, 80, 128)); p = h.load()
    for y in range(h.height):
        for x in range(h.width):
            r, g, b, a = p[x, y]
            if a and ((y < 7 and not 21 <= x <= 25) or (y < 20 and not (g > r and g > b) and not (x < 14 or x > 36) and max(r, g, b) > 40 and not (r > 190 and g > 90)) or (x > 46 and y < 26)): p[x, y] = (0, 0, 0, 0)
    main(h, .02).save(f'{OUT}/F-hang.png')
