# ART-PLAN pilot contact sheets: for each view, its rounds side by side (map area only, labelled), one JPEG a view,
# plus all views at half size in one sheet.
#   ~/.venvs/worldsim/bin/python -I assets/wip/artplan/sheet.py r0 r1 r3 ...   -> shots/cmp/<view>.jpg, shots/cmp/all.jpg
import sys, os
from PIL import Image, ImageDraw

here = os.path.dirname(os.path.abspath(__file__))
rounds = sys.argv[1:]
LABEL = {'r0': 'before (committed art)', 'r1': 'R1 ground-pure cuts', 'r3': 'R1 + R3 macro', 'r2': 'R2 compositor + macro',
         'r5': 'R1 + R3, master palette', 'r6': 'R1 + R3 + worldgen shape (W2, W3)', 'r7': 'R2 + worldgen shape'}


def crop(im):
    # The map's canvas: the box inside the dark page, found on the middle row and column.
    im = im.convert('RGB'); w, h = im.size; px = im.load(); bg = px[5, h - 5]
    busy = lambda p: sum(abs(p[i] - bg[i]) for i in range(3)) > 40
    xs = [x for x in range(w) if busy(px[x, 300])]
    ys = [y for y in range(h) if busy(px[w // 2, y])]
    box = (min(xs) + 4, 62, max(xs) - 4, max(ys) - 60) if xs and ys else (0, 0, w, h)
    return im.crop(box)


views = sorted({f[:-4] for r in rounds for f in os.listdir(os.path.join(here, 'shots', r)) if f.endswith('.png')})
out = os.path.join(here, 'shots', 'cmp'); os.makedirs(out, exist_ok=True)
rows = []
for v in views:
    ims = []
    for r in rounds:
        p = os.path.join(here, 'shots', r, v + '.png')
        ims.append((r, crop(Image.open(p)) if os.path.exists(p) else None))
    w = max(i.size[0] for _, i in ims if i); h = max(i.size[1] for _, i in ims if i)
    sheet = Image.new('RGB', (w * len(ims) + 8 * (len(ims) - 1), h + 28), (20, 22, 24))
    d = ImageDraw.Draw(sheet)
    for k, (r, i) in enumerate(ims):
        x = k * (w + 8)
        d.text((x + 6, 6), f'{v}: {LABEL.get(r, r)}', fill=(230, 230, 220))
        if i: sheet.paste(i, (x, 28))
    sheet.save(os.path.join(out, v + '.jpg'), quality=88)
    rows.append(sheet.resize((sheet.size[0] // 2, sheet.size[1] // 2), Image.LANCZOS))
allw = max(r.size[0] for r in rows); allh = sum(r.size[1] for r in rows)
a = Image.new('RGB', (allw, allh), (20, 22, 24)); y = 0
for r in rows: a.paste(r, (0, y)); y += r.size[1]
a.save(os.path.join(out, 'all.jpg'), quality=85)
print(len(views), 'views ->', out)
