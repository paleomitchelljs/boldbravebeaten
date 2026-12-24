# Ground-pure cut sheets (docs/world/ART-PLAN.md R1): a corner sheet's `cut` made from its uncut sheet so that it holds
# only its own (upper) ground. The tiler draws the cut sheet wherever the ground beside it is not the sheet's `over`;
# a cut sheet that keeps the lower ground's transition pixels (grass blades, a rim) lays them on ash, dirt or sand.
#   1. flood: the lower ground's own pixels (the all-lower tile's pixel at that place) joined to a lower corner go
#      (tools/cutsheet.py's method);
#   2. peel: then, repeatedly, an opaque pixel touching a cut one whose colour lies clearly nearer the lower tile's
#      palette than the upper tiles' (Lab, `--margin`) goes;
#   3. clean: spikes (an opaque pixel with at most one opaque side) cleared, pinholes (a cut pixel with three or four
#      opaque sides) filled from a neighbour.
# Only tiles with a lower corner change; all-upper tiles are copied. Writes the `cut` path given (a build output).
#   ~/.venvs/worldsim/bin/python tools/purecut.py UNCUT.png OUT-cut.png [--corners=UULU,...] [--cols=4] [--cell=64]
#        [--margin=0.8] [--peel=12] [--far=14]
# --far: Lab distance from the nearest upper colour past which an edge pixel is a rim, whatever the lower ground.
import sys
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import label, distance_transform_cdt

PIXELLAB16 = 'UULU ULUL LULL UULL LUUL ULLL LLLL LLLU ULUU LLUU LLUL LULU UUUU UUUL ULLU LUUU'.split()


def lab(rgb):
    c = rgb.astype(np.float64) / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ m.T / np.array([0.9505, 1.0, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def purecut(src, out, corners=None, cols=4, cell=64, margin=0.8, peel=12, far=14.0, common=4, band=6, enrich=4.0):
    im = np.array(Image.open(src).convert('RGBA'))
    H, W = im.shape[:2]
    rows = H // cell
    n = rows * cols
    corners = list(corners or PIXELLAB16)
    corners += ['UUUU'] * max(0, n - len(corners))
    tile = lambda k: im[(k // cols) * cell:(k // cols + 1) * cell, (k % cols) * cell:(k % cols + 1) * cell]
    k0 = corners.index('LLLL')
    low = tile(k0)
    ups = [tile(k) for k, c in enumerate(corners[:n]) if c == 'UUUU']
    pal = lambda ts: np.unique(np.concatenate([t[..., :3][t[..., 3] > 0] for t in ts]), axis=0)
    lowpal = pal([low])
    # The upper palette: colours seen at least `common` times in the all-upper tiles (a few stray rim pixels there
    # don't make the rim the upper ground's).
    allup = np.concatenate([t[..., :3][t[..., 3] > 0] for t in ups])
    cols_, counts = np.unique(allup, axis=0, return_counts=True)
    uppal = cols_[counts >= common] if (counts >= common).sum() >= 4 else cols_
    # The two palettes share colours (a blend tile's shadow); a colour in both counts as upper.
    shared = set(map(tuple, uppal))
    lowonly = np.array([c for c in map(tuple, lowpal) if c not in shared]) if len(lowpal) else lowpal
    kl, ku = cKDTree(lab(lowonly)) if len(lowonly) else None, cKDTree(lab(uppal))
    # Rim colours: a colour `enrich` times more common within `band` px of the lower ground (in the edge tiles, the
    # flooded lower ground standing for the cut) than in the all-upper tiles (moss in a cobble's joints is upper; the same
    # green as a solid band round every patch is rim).
    upfreq = {tuple(c): n / len(allup) for c, n in zip(cols_, counts)}
    near, total = {}, 0
    for k in range(n):
        code = corners[k]
        if 'L' not in code or code == 'LLLL':
            continue
        t = tile(k)
        same = np.all(t[..., :3] == low[..., :3], -1)
        d = distance_transform_cdt(~same, metric='chessboard')
        sel = (d > 0) & (d <= band) & (t[..., 3] > 0)
        cs = t[..., :3][sel]
        total += len(cs)
        for c in map(tuple, cs):
            near[c] = near.get(c, 0) + 1
    rim = {c for c, m in near.items() if m >= 8 and m / max(total, 1) >= enrich * upfreq.get(c, 0.0)}
    res = im.copy()
    stats = {'flood': 0, 'peel': 0, 'spike': 0, 'fill': 0}
    for k in range(n):
        code = corners[k]
        if 'L' not in code or code == 'LLLL':
            if code == 'LLLL':
                t = res[(k // cols) * cell:(k // cols + 1) * cell, (k % cols) * cell:(k % cols + 1) * cell]
                t[..., 3] = 0
            continue
        y0, x0 = (k // cols) * cell, (k % cols) * cell
        t = res[y0:y0 + cell, x0:x0 + cell]
        # 1. flood from each lower corner through pixels equal to the all-lower tile's.
        same = np.all(t[..., :3] == low[..., :3], -1) & (t[..., 3] > 0)
        lab_, _ = label(same, structure=[[0, 1, 0], [1, 1, 1], [0, 1, 0]])
        gone = np.zeros((cell, cell), bool)
        for ch, (cy, cx) in zip(code, ((0, 0), (0, cell - 1), (cell - 1, 0), (cell - 1, cell - 1))):
            if ch == 'L' and lab_[cy, cx]:
                gone |= lab_ == lab_[cy, cx]
        stats['flood'] += int(gone.sum())
        t[gone, 3] = 0
        # 2. peel the lower ground's fringe: nearer the lower ground (`margin`), or far from every upper colour (`far`:
        # a baked rim of neither, a teal band, foam). Only pixels touching the cut, `peel` rounds.
        px = lab(t[..., :3].reshape(-1, 3))
        du, _ = ku.query(px)
        lowish = du > far
        if rim:
            lowish |= np.array([tuple(c) in rim for c in t[..., :3].reshape(-1, 3)])
        if kl is not None:
            dl, _ = kl.query(px)
            lowish |= dl < du * margin
        lowish = lowish.reshape(cell, cell)
        for _ in range(peel):
            op = t[..., 3] > 0
            tr = ~op
            touch = np.zeros_like(op)
            touch[1:] |= tr[:-1]; touch[:-1] |= tr[1:]; touch[:, 1:] |= tr[:, :-1]; touch[:, :-1] |= tr[:, 1:]
            hit = op & touch & lowish
            if not hit.any():
                break
            stats['peel'] += int(hit.sum())
            t[hit, 3] = 0
        # 3. clean: islands under `speck` px (left by the peel, away from the ground's body) go.
        isl, ni = label(t[..., 3] > 0)
        if ni > 1:
            sizes = np.bincount(isl.ravel())
            small = (sizes < 12)
            small[0] = False
            drop = small[isl]
            stats['spike'] += int(drop.sum())
            t[drop, 3] = 0
        for _ in range(2):
            op = t[..., 3] > 0
            p = np.pad(op, 1)
            nb = p[:-2, 1:-1].astype(int) + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]
            spike = op & (nb <= 1)
            stats['spike'] += int(spike.sum())
            t[spike, 3] = 0
            op = t[..., 3] > 0
            p = np.pad(op, 1)
            nb = p[:-2, 1:-1].astype(int) + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]
            hole = ~op & (nb >= 3)
            for y, x in zip(*np.nonzero(hole)):
                for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < cell and 0 <= xx < cell and t[yy, xx, 3] > 0 and not lowish[yy, xx]:
                        t[y, x] = t[yy, xx]
                        stats['fill'] += 1
                        break
    Image.fromarray(res).save(out, optimize=True)
    return stats


if __name__ == '__main__':
    o = {a.split('=')[0]: a.split('=', 1)[1] for a in sys.argv if a.startswith('--') and '=' in a}
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    s = purecut(a[0], a[1], o['--corners'].split(',') if '--corners' in o else None, int(o.get('--cols', 4)),
                int(o.get('--cell', 64)), float(o.get('--margin', 0.8)), int(o.get('--peel', 12)), float(o.get('--far', 14)))
    print(a[1], s)
