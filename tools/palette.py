# Master palette (docs/world/ART-PLAN.md B2): one colour list for the open world, from the reference figures and the
# ground's own tiles, so sheets made at different times share colours instead of each pass grading its own.
#   build: ~/.venvs/worldsim/bin/python -I tools/palette.py build [--n=64] -> assets/world/palette.json, palette.png
#          k-means in Lab over pixels of the w1 plain tiles (each terrain's all-upper tile), the props sheets and the
#          reference figures' south views (SPRITES.md "Style"), each source weighted to `--weights=ground,props,figures`.
#   map:   ~/.venvs/worldsim/bin/python -I tools/palette.py map SRC_DIR OUT_DIR   every PNG under SRC_DIR to the nearest
#          palette colour (Lab), alpha kept, into OUT_DIR (same tree). For pilots; `palette` on PixelLab calls for new art.
#   stats: ~/.venvs/worldsim/bin/python -I tools/palette.py stats SRC_DIR   mean and p95 Lab error of the map, per file
import sys, os, json, glob
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.cluster.vq import kmeans2

ROOT = os.path.join(os.path.dirname(__file__), '..')
REF = ['Beren', 'Spawnee', 'Jabiku', 'Venril', 'Xalgoz', 'Cyrus', 'Arvir', 'Krump', 'Gnoll', 'Orc_Warrior', 'Crusader',
       'Goblin', 'Skeleton', 'Mummy_Lord', 'Ambassador', 'Sorkvild', 'Gowra', 'Lorc', 'Snake_Spear', 'Goblin_Shaman']


def lab(rgb):
    c = rgb.astype(np.float64) / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ m.T / np.array([0.9505, 1.0, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def unlab(L):
    fy = (L[..., 0] + 16) / 116
    fx, fz = fy + L[..., 1] / 500, fy - L[..., 2] / 200
    inv = lambda f: np.where(f ** 3 > 0.008856, f ** 3, (f - 16 / 116) / 7.787)
    xyz = np.stack([inv(fx), inv(fy), inv(fz)], -1) * np.array([0.9505, 1.0, 1.089])
    m = np.linalg.inv(np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]))
    c = xyz @ m.T
    c = np.where(c > 0.0031308, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055, 12.92 * c)
    return np.clip(np.round(c * 255), 0, 255).astype(np.uint8)


def pixels(path, box=None):
    im = Image.open(path).convert('RGBA')
    if box: im = im.crop(box)
    a = np.array(im).reshape(-1, 4)
    return a[a[:, 3] > 127][:, :3]


def sources():
    w1 = os.path.join(ROOT, 'art/worldtiles/w1')
    ground = []
    sheets = json.load(open(os.path.join(ROOT, 'assets/world/plain-tiles.json')))
    for f, (x, y) in sheets.items():
        p = os.path.join(w1, f)
        if os.path.exists(p): ground.append(pixels(p, (x, y, x + 64, y + 64)))
    props = [pixels(p) for p in glob.glob(os.path.join(w1, '*props*.png'))]
    figs = []
    for n in REF:
        g = sorted(glob.glob(os.path.join(ROOT, 'art/characters/pixellab', n, '*/rotations/south.png')))
        if g: figs.append(pixels(g[0]))
    return [np.concatenate(x) if x else np.zeros((0, 3), np.uint8) for x in (ground, props, figs)]


def build(n, weights):
    rng = np.random.default_rng(7)
    parts = []
    for src, w in zip(sources(), weights):
        if not len(src) or not w: continue
        k = int(60000 * w)
        parts.append(src[rng.integers(0, len(src), k)])
    X = lab(np.concatenate(parts))
    cent, _ = kmeans2(X, n, minit='++', seed=7, iter=30)
    cent = cent[np.argsort(cent[:, 0])]
    rgb = unlab(cent)
    hexes = ['#%02x%02x%02x' % tuple(c) for c in rgb]
    json.dump({'n': n, 'weights': weights, 'colors': hexes}, open(os.path.join(ROOT, 'assets/world/palette.json'), 'w'), indent=1)
    sw = Image.new('RGB', (16 * 16, 16 * ((n + 15) // 16)))
    for i, c in enumerate(rgb): sw.paste(tuple(int(v) for v in c), ((i % 16) * 16, (i // 16) * 16, (i % 16) * 16 + 16, (i // 16) * 16 + 16))
    sw.save(os.path.join(ROOT, 'assets/world/palette.png'))
    print(f'{n} colours -> assets/world/palette.json, palette.png')


def load():
    hexes = json.load(open(os.path.join(ROOT, 'assets/world/palette.json')))['colors']
    rgb = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in hexes], np.uint8)
    return rgb, cKDTree(lab(rgb))


def mapfile(src, out, rgb, tree):
    a = np.array(Image.open(src).convert('RGBA'))
    flat = a[..., :3].reshape(-1, 3)
    u, inv = np.unique(flat, axis=0, return_inverse=True)
    d, idx = tree.query(lab(u))
    a[..., :3] = rgb[idx][inv.reshape(-1)].reshape(a.shape[0], a.shape[1], 3)
    if out:
        os.makedirs(os.path.dirname(out), exist_ok=True)
        Image.fromarray(a).save(out)
    w = np.bincount(inv.reshape(-1), minlength=len(u))
    return float((d * w).sum() / w.sum()), float(np.percentile(np.repeat(d, w), 95))


if __name__ == '__main__':
    o = {x.split('=')[0]: x.split('=', 1)[1] for x in sys.argv if x.startswith('--') and '=' in x}
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    if a[0] == 'build':
        build(int(o.get('--n', 64)), [float(v) for v in o.get('--weights', '0.7,0.15,0.15').split(',')])
    elif a[0] in ('map', 'stats'):
        rgb, tree = load()
        errs = []
        for src in glob.glob(os.path.join(a[1], '**/*.png'), recursive=True):
            out = os.path.join(a[2], os.path.relpath(src, a[1])) if a[0] == 'map' else None
            m, p = mapfile(src, out, rgb, tree)
            errs.append((m, p, os.path.relpath(src, a[1])))
        errs.sort(reverse=True)
        print(f'{len(errs)} files; mean error {np.mean([e[0] for e in errs]):.2f} Lab; worst:')
        for m, p, f in errs[:8]: print(f'  {f}: mean {m:.1f}, p95 {p:.1f}')
