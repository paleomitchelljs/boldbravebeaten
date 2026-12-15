# Clean edges (the user, 2026-12-15: a cliff's baked pale-green/tan rim clashes with any other ground): in a cut sheet,
# the colours found almost only within --band px of the cut (ratio >= --ratio) are the old ground's rim; those pixels,
# within --band px of transparency, go transparent, repeated --passes times. --drop=TILE.png,...: those tiles' colours go
# transparent anywhere (leftover lower ground). --sat=S: instead of the ratio, every pixel within the band whose
# saturation is >= S (a grey rock's rim of tan or green). --lower: the sheet's own all-lower tile (64 px at 128,192)
# (--lowerat=X,Y: elsewhere, e.g. 128,64 in an ov/ sheet) gives the old ground: its colours dropped anywhere, and band pixels within --dist (RGB) of them cleared.
# Sheets changed in place; --dry reports only.
#   python3 tools/rimstrip.py CUT.png ... [--band=4] [--ratio=0.85 | --sat=0.18] [--passes=2] [--drop=a.png,b.png] [--dry]
import sys, colorsys
from PIL import Image
o = {a.split('=')[0]: a.split('=', 1)[1] for a in sys.argv if a.startswith('--') and '=' in a}
band, ratio, passes = int(o.get('--band', 4)), float(o.get('--ratio', 0.85)), int(o.get('--passes', 2))
drop = set()
for t in filter(None, o.get('--drop', '').split(',')): drop |= set(Image.open(t).convert('RGB').get_flattened_data())
for f in [a for a in sys.argv[1:] if not a.startswith('--')]:
    im = Image.open(f).convert('RGBA'); W, H = im.size; px = im.load(); n = 0
    lx, ly = map(int, o.get('--lowerat', '128,192').split(','))
    low = set(p[:3] for p in im.crop((lx, ly, lx + 64, ly + 64)).get_flattened_data() if p[3]) if '--lower' in sys.argv else set()
    dist = float(o.get('--dist', 40))
    near_low = lambda c: any(abs(c[0] - l[0]) + abs(c[1] - l[1]) + abs(c[2] - l[2]) < dist for l in low)
    drop_f = drop | low
    for x in range(W):
        for y in range(H):
            if px[x, y][3] and px[x, y][:3] in drop_f: px[x, y] = (0, 0, 0, 0); n += 1
    for _ in range(passes):
        a = [[px[x, y][3] > 0 for y in range(H)] for x in range(W)]
        d = [[0 if not a[x][y] else 99 for y in range(H)] for x in range(W)]   # chebyshev distance to transparency
        for k in range(band):
            for x in range(W):
                for y in range(H):
                    if d[x][y] == 99 and any(d[xx][yy] == k for xx in (x - 1, x, x + 1) for yy in (y - 1, y, y + 1) if 0 <= xx < W and 0 <= yy < H): d[x][y] = k + 1
        near, tot = {}, {}
        for x in range(W):
            for y in range(H):
                if not a[x][y]: continue
                c = px[x, y][:3]; tot[c] = tot.get(c, 0) + 1
                if d[x][y] <= band: near[c] = near.get(c, 0) + 1
        if low: rim = {c for c in tot if near_low(c)}
        elif '--sat' in o: rim = {c for c in tot if colorsys.rgb_to_hsv(*(v / 255 for v in c))[1] >= float(o['--sat'])}
        else: rim = {c for c in tot if tot[c] >= 4 and near.get(c, 0) / tot[c] >= ratio}
        for x in range(W):
            for y in range(H):
                if a[x][y] and d[x][y] <= band and px[x, y][:3] in rim: px[x, y] = (0, 0, 0, 0); n += 1
    print(f, n, 'px cleared')
    if '--dry' not in sys.argv: im.save(f)
