# Inpainting masks for the doors (white = paint, black = keep): the door square and what its structure covers.
#   ~/.venvs/worldsim/bin/python assets/wip/eqdungeons/blend/mask.py name x0 y0 x1 y1   (box in the 192 crop)
import sys, base64, io, os
from PIL import Image, ImageDraw, ImageFilter
B = os.path.dirname(os.path.abspath(__file__))
n, x0, y0, x1, y1 = sys.argv[1], *map(int, sys.argv[2:6])
m = Image.new('L', (192, 192), 0); ImageDraw.Draw(m).rounded_rectangle((x0, y0, x1, y1), radius=18, fill=255)
m.save(f'{B}/{n}-mask.png')
for f in ('ground', 'mask'):
    buf = io.BytesIO(); Image.open(f'{B}/{n}-{f}.png').save(buf, 'PNG')
    open(f'{B}/{n}-{f}.b64', 'w').write(base64.b64encode(buf.getvalue()).decode())
print(len(open(f'{B}/{n}-ground.b64').read()))
