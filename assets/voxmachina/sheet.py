# Contact sheets of the Vox Machina sprites: every view of each, and the lineup at one scale.
#   python3 assets/voxmachina/sheet.py OUTDIR [NAME...]
import sys, os
from PIL import Image, ImageDraw
R = 'assets/voxmachina/sprites'
D = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west']
ORDER = ['Grog', 'Keyleth', 'Percy', 'Vax', 'Vex', 'Trinket', 'Scanlan', 'Pike']
out = sys.argv[1]; names = sys.argv[2:] or [n for n in ORDER if os.path.isdir(f'{R}/{n}')]
def views(n):
    st = 'Idle' if os.path.isdir(f'{R}/{n}/Idle') else sorted(d for d in os.listdir(f'{R}/{n}') if os.path.isdir(f'{R}/{n}/{d}'))[0]
    return {d: Image.open(f'{R}/{n}/{st}/rotations/{d}.png').convert('RGBA') for d in D}
os.makedirs(out, exist_ok=True); south = []
for n in names:
    v = views(n); w, h = v['south'].size; z = 3
    s = Image.new('RGBA', (w * 4 * z, h * 2 * z), (96, 110, 92, 255))
    for i, d in enumerate(D):
        im = v[d].resize((w * z, h * z), 0); s.alpha_composite(im, ((i % 4) * w * z, (i // 4) * h * z))
    s.save(f'{out}/{n}.png')
    b = v['south'].getbbox(); south.append((n, v['south'].crop(b)))
    print(n, v['south'].size, 'drawn', b[2] - b[0], 'x', b[3] - b[1], {d[:1] + (d.split('-')[1][:1] if '-' in d else ''): im.getbbox() for d, im in v.items()})
z = 4; W = sum(i.width + 8 for _, i in south) + 8; H = max(i.height for _, i in south) + 16
s = Image.new('RGBA', (W, H), (96, 110, 92, 255)); x = 8
for n, i in south: s.alpha_composite(i, (x, H - 8 - i.height)); x += i.width + 8
s.resize((W * z, H * z), 0).save(f'{out}/lineup.png')
# Every view of everyone on one picture.
z = 2; vs = [views(n) for n in names]; W = 128 * 8; H = sum(v['south'].height + 6 for v in vs)
s = Image.new('RGBA', (W, H), (96, 110, 92, 255)); y = 0
for v in vs:
    w, h = v['south'].size
    for i, d in enumerate(D): s.alpha_composite(v[d], (i * 128 + (128 - w) // 2, y))
    y += h + 6
s.resize((W * z, H * z), 0).save(f'{out}/views.png')
