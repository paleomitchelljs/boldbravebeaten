# A contact sheet of the art pass's shots: each view's map area, rounds side by side (before | r1 | ...), one row a view.
#   ~/.venvs/worldsim/bin/python tools/artsheet.py out.png before r1 [r2 ...] [--only lake,coast]
import sys, os
from PIL import Image, ImageDraw
args = [a for a in sys.argv[1:] if not a.startswith('--')]
only = next((a.split('=', 1)[1].split(',') for a in sys.argv[1:] if a.startswith('--only=')), None)
out, rounds = args[0], args[1:]
D = 'assets/wip/artpass/shots'
names = [l.split()[0] for l in open('assets/wip/artpass/spots.txt') if l.strip() and not l.startswith('#')]
if only: names = [n for n in names if n in only]
BOX = (20, 100, 1260, 860)          # the map inside a 1280x900 shot
W, H = (BOX[2] - BOX[0]) // 2, (BOX[3] - BOX[1]) // 2
sheet = Image.new('RGB', (len(rounds) * (W + 6) + 90, len(names) * (H + 6)), (20, 20, 20))
d = ImageDraw.Draw(sheet)
for r, n in enumerate(names):
    d.text((4, r * (H + 6) + 4), n, fill=(230, 230, 230))
    for c, rd in enumerate(rounds):
        f = os.path.join(D, rd, n + '.png')
        if not os.path.exists(f): continue
        im = Image.open(f).convert('RGB').crop(BOX).resize((W, H), Image.LANCZOS)
        sheet.paste(im, (90 + c * (W + 6), r * (H + 6)))
        d.text((94 + c * (W + 6), r * (H + 6) + 4), rd, fill=(255, 255, 120))
sheet.save(out); print(out, sheet.size)
