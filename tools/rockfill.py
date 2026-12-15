# A rock set's fill tile made rugged (ART-IMPROVEMENT.md F4: PixelLab's all-upper tile of a rock set is flat gravel,
# which reads walkable): decor pieces composited onto it with wrap-around (seamless), seeded. Then
# tools/reground.py OLD NEW sheets swaps it in wherever the old fill shows.
#   python3 tools/rockfill.py TILE.png OUT.png DECOR.png "x,y,w,h;x,y,w,h;..." [--n=7] [--seed=3]
import sys, random
from PIL import Image
o = {a.split('=')[0]: a.split('=')[1] for a in sys.argv if a.startswith('--')}
a = [s for s in sys.argv[1:] if not s.startswith('--')]
tile = Image.open(a[0]).convert('RGBA'); dec = Image.open(a[2]).convert('RGBA')
rects = [tuple(map(int, r.split(','))) for r in a[3].split(';')]
rnd = random.Random(int(o.get('--seed', 3))); T = tile.width
big = Image.new('RGBA', (T * 3, T * 3))
for i in range(3):
    for j in range(3): big.paste(tile, (i * T, j * T))
for k in range(int(o.get('--n', 7))):
    x, y, w, h = rects[k % len(rects)]; p = dec.crop((x, y, x + w, y + h))
    px, py = rnd.randrange(T), rnd.randrange(T)
    for i in range(3):
        for j in range(3): big.alpha_composite(p, (T + px - w // 2 + (i - 1) * T, T + py - h // 2 + (j - 1) * T))
big.crop((T, T, 2 * T, 2 * T)).save(a[1]); print(a[1])
