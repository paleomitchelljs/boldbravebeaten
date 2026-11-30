#!/usr/bin/env python3
"""A city wall sheet chained on citywall's grass: its grass pixels swapped for the plain, graded grass of
plain/citywall.png (same pixels at the same place, as PixelLab's chained sets paste it), then cut (cutsheet --cliff).

    ~/.venvs/worldsim/bin/python tools/wallsheet.py assets/wip/w1/sheets/wall_iitanii.png [...]

Writes art/worldtiles/w1/plain/<name>.png and <name>-cut.png. Skips plaingrounds and grade (see assets/wip/w1/README.md).
"""
import sys, os, subprocess
from PIL import Image
W1 = 'art/worldtiles/w1'
raw = Image.open('assets/wip/w1/sheets/citywall.png').convert('RGBA').crop((128, 128, 192, 192)).load()
plain = Image.open(f'{W1}/plain/citywall.png').convert('RGBA').crop((128, 128, 192, 192)).load()
for src in sys.argv[1:]:
    im = Image.open(src).convert('RGBA'); px = im.load(); n = 0
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y] == raw[x % 64, y % 64]: px[x, y] = plain[x % 64, y % 64]; n += 1
    out = f'{W1}/plain/{os.path.basename(src)}'
    im.save(out)
    subprocess.run([sys.executable, 'tools/cutsheet.py', '--cliff', out], check=True)
    print(out, n, 'grass pixels')
