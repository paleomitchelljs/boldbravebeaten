# questcrop.py RAW OUT [battle] [dx dy] [box]: a 4:3 crop of a 1280x900 shot, centred on the party (explore) or the given box (battle); JPEG, Used by tools/questbook.sh.
import sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
W, H = im.size
battle = len(sys.argv) > 3 and sys.argv[3] == 'battle'
dx = int(sys.argv[4]) if len(sys.argv) > 4 else 0
dy = int(sys.argv[5]) if len(sys.argv) > 5 else 0
if battle:
    box = tuple(int(v) for v in sys.argv[6].split(',')) if len(sys.argv) > 6 else None
else:
    top, bot = 62, 636   # map panel at 1280x900, above the log
    h = bot - top; w = h * 4 // 3
    cx = W // 2 + dx
    box = (cx - w // 2, top + dy, cx + w // 2, bot + dy)
im = im.crop(box)
im.save(out, quality=90)
print(out, box)
