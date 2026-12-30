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
if __name__ == '__main__':
    sheet('props', 90, {'table': ((0, 8, 512, 165), 48), 'barrel-bow': ((0, 165, 131, 380), 52), 'barrel-flowers': ((136, 165, 272, 380), 54), 'gold': ((272, 262, 396, 380), 40), 'bell': ((385, 165, 512, 380), 92), 'teeth': ((8, 392, 128, 502), 30), 'eye': ((132, 400, 224, 502), 24), 'goblet': ((232, 384, 326, 505), 30), 'mouse': ((330, 392, 412, 505), 16), 'cup': ((412, 378, 512, 505), 24)})
    # poses: cut by cell, already clear
    P = {'poseA': (128, 128, ['vax-joy', 'vex-hair', 'key-snatch', 'percy-fire']), 'poseB': (128, 128, ['vex-draw', 'vax-lunge', 'vax-reach', 'vex-run']),
         'poseD': (128, 128, ['key-cast', 'key-bend', 'percy-point', 'percy-hand']), 'poseE': (128, 176, ['grog-stoop', 'grog-swing']), 'poseF': (84, 128, ['vex-wink', 'vex-cup', 'vex-shock', 'vex-bend', 'vax-bored', 'vax-point']),
         'bigA': (128, 176, ['B-vex-wink', 'B-vax-bored']), 'bigB': (128, 200, ['B-key-snatch', 'B-vex-smile']), 'bigD': (256, 256, ['B-grog']), 'close': (256, 240, ['C-vex-mouse']), 'naga': (204, 320, ['naga']), 'bigG': (0, 224, ['B-jam', 'B-vex-shock']), 'bigP': (256, 216, ['B-percy-fire']), 'fixSack': (192, 224, ['F-sack']), 'fixBarrel': (208, 256, ['F-barrel']), 'fixArrow': (208, 196, ['F-arrow'])}
    for sh, (cw, ch, ns) in P.items():
        im = raw(sh); cols = im.width // cw if cw else 3; edges = {'bigA': [0, 110, 256], 'bigG': [0, 182, 256]}.get(sh)
        for i, n in enumerate(ns):
            box = (edges[i], 0, edges[i + 1], ch) if edges else (cw * (i % cols), ch * (i // cols), cw * (i % cols) + cw, ch * (i // cols) + ch)
            save(n, main(hard(im.crop(box))))

    # --- small repairs by hand ---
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
