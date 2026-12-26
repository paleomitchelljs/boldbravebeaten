#!/usr/bin/env python3
"""Strips the fringe of its own old ground from a cliff set's cut sheet (a green line round every wall, an orange one
round the canopy), so the wall stands on whatever ground lies there (terrain `alwaysCut`).
  python3 tools/cutrim.py CUT.png OUT.png green|tan|lime [depth]
From the cut-away part inward, up to `depth` px (default 9), pixels of the fringe's hue go; loose bits left go too."""
import sys
import numpy as np
from PIL import Image
src, out, hue = sys.argv[1:4]; depth = int(sys.argv[4]) if len(sys.argv) > 4 else 9
im = np.array(Image.open(src).convert('RGBA')); H, W = im.shape[:2]; C = 64
r, g, b = (im[..., k].astype(int) for k in range(3))
fr = {'green': (g > r + 3) & (g > b + 8), 'lime': (g > b + 24) & (g > 95), 'tan': (r > b + 22) & (r > 62)}[hue]
near = lambda m: np.pad(m, 1, mode='edge')
for y0 in range(0, H, C):
    for x0 in range(0, W, C):
        t = im[y0:y0 + C, x0:x0 + C]; f = fr[y0:y0 + C, x0:x0 + C]; gone = t[..., 3] < 128
        if not gone.any(): continue
        for _ in range(depth):
            q = near(gone); touch = q[2:, 1:-1] | q[:-2, 1:-1] | q[1:-1, 2:] | q[1:-1, :-2] | q[2:, 2:] | q[:-2, :-2] | q[2:, :-2] | q[:-2, 2:]
            gone = gone | (touch & f)
        for _ in range(3):          # specks and single-pixel spurs
            q = near(gone).astype(int); n = sum(np.roll(np.roll(q, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dx or dy)[1:-1, 1:-1]
            gone = np.where(n >= 6, True, gone)
        t[gone] = 0; t[~gone, 3] = 255
Image.fromarray(im).save(out, optimize=True); print(out)
