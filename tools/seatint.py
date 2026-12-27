#!/usr/bin/env python3
"""The deep sea as a tint over the lake's moving water (2026-12-12): from a wang sheet's cut (its lower ground, the
lake water, cut away), a sheet of one dark colour at `alpha` where the sea is, feathered `blur` art pixels at its edge,
tile by tile (edges clamped, so tiles still meet). The renderer draws the lake's animation under the sea's squares
(tileset `animUnder`), so sea and shallows move as one surface and meet in a soft gradient.
  ~/.venvs/worldsim/bin/python tools/seatint.py CUT.png OUT.png [--color 60,63,74] [--alpha 0.6] [--blur 2.5] [--cell 64]
  python3 tools/seatint.py --soft OUT.png [--color ..] [--alpha ..] [--steps 5] [--from 0.12] [--to 0.8]
`--soft` needs no CUT: the tint deepens over a whole square in `steps` even bands (an outline that wanders a little),
so a shoal has no stair-stepped edge. Used for the sea, the shallows and the reed beds.
Colour and alpha: the sea's old mean = alpha * colour + (1 - alpha) * the water animation's mean."""
import sys
from PIL import Image, ImageFilter

args = sys.argv[1:]
if args and args[0] == '--soft':
    import numpy as np
    from cleanedge import P16, tilenoise
    opt = dict(zip(args[2::2], args[3::2])); get = lambda k, d: opt.get(k, d)
    col = [int(v) for v in get('--color', '60,63,74').split(',')]; C = 64
    A, lo, hi, steps = (float(get(k, d)) for k, d in (('--alpha', 0.6), ('--from', 0.12), ('--to', 0.8), ('--steps', 5)))
    rng = np.random.default_rng(int(get('--seed', 5))); n = 0.09 * tilenoise(rng, 32) + 0.05 * tilenoise(rng, 16) + 0.02 * tilenoise(rng, 8)
    t = (np.arange(C) + 0.5) / C; fx, fy = t[None, :], t[:, None]; res = np.zeros((4 * C, 4 * C, 4), np.uint8)
    for i, k in enumerate(P16):
        nw, ne, sw, se = (float(ch == 'U') for ch in k)
        f = (nw * (1 - fx) + ne * fx) * (1 - fy) + (sw * (1 - fx) + se * fx) * fy
        v = np.clip((f + (n if len(set(k)) > 1 else 0) - lo) / (hi - lo), 0, 1); v = np.floor(v * steps + 1e-6) / steps
        y, x = i // 4 * C, i % 4 * C
        res[y:y + C, x:x + C, :3] = col; res[y:y + C, x:x + C, 3] = np.round(v * A * 255)
    Image.fromarray(res, 'RGBA').save(args[1]); print(args[1]); sys.exit()
opt = {'--color': '60,63,74', '--alpha': '0.6', '--blur': '2.5', '--cell': '64'}
pos = []
i = 0
while i < len(args):
    if args[i] in opt:
        opt[args[i]] = args[i + 1]; i += 2
    else:
        pos.append(args[i]); i += 1
src, out = pos
col = tuple(int(v) for v in opt['--color'].split(','))
alpha, blur, cell = float(opt['--alpha']), float(opt['--blur']), int(opt['--cell'])

cut = Image.open(src).convert('RGBA')
W, H = cut.size
res = Image.new('RGBA', (W, H), (0, 0, 0, 0))
pad = int(blur * 3) + 1
for ty in range(0, H, cell):
    for tx in range(0, W, cell):
        m = cut.crop((tx, ty, tx + cell, ty + cell)).getchannel('A').point(lambda a: 255 if a > 127 else 0)
        # clamp the edges: pad by repeating the border pixels, blur, crop back
        big = Image.new('L', (cell + 2 * pad, cell + 2 * pad))
        big.paste(m.resize((cell + 2 * pad, cell + 2 * pad), Image.NEAREST))
        big.paste(m, (pad, pad))
        for k in range(pad):
            big.paste(m.crop((0, 0, cell, 1)), (pad, k)); big.paste(m.crop((0, cell - 1, cell, cell)), (pad, cell + pad + k))
        for k in range(pad):
            big.paste(big.crop((pad, 0, pad + 1, cell + 2 * pad)), (k, 0)); big.paste(big.crop((cell + pad - 1, 0, cell + pad, cell + 2 * pad)), (cell + pad + k, 0))
        if blur > 0:
            big = big.filter(ImageFilter.GaussianBlur(blur))
        a = big.crop((pad, pad, pad + cell, pad + cell)).point(lambda v: int(round(v * alpha)))
        tile = Image.new('RGBA', (cell, cell), col + (0,))
        tile.putalpha(a)
        res.paste(tile, (tx, ty))
res.save(out)
print(out, res.size)
