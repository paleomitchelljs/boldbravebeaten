# Ground overhaul (docs/world/ART.md): a fetched PixelLab sheet (assets/wip/w1/sheets/NAME.png + .meta.json) to
# art/worldtiles/w1/ov/OUT.png in PixelLab's 16 order (no `corners` in the tileset), its cut sheet beside it
# (tools/cutsheet.py), and with --tile=upper|lower that terrain's fill tile as OUT-tile.png.
#   python3 tools/ovsheet.py root-b grass-water --tile=upper
import sys, json, os, subprocess
from PIL import Image
PIXELLAB16 = 'UULU ULUL LULL UULL LUUL ULLL LLLL LLLU ULUU LLUU LLUL LULU UUUU UUUL ULLU LUUU'.split()
name, out = sys.argv[1], sys.argv[2]
src = f'assets/wip/w1/sheets/{name}'
meta = json.load(open(src + '.meta.json')); im = Image.open(src + '.png').convert('RGBA')
tiles = {}
for t in meta['tileset_data']['tiles']:
    c = t['corners']; b = t['bounding_box']
    k = ''.join('U' if c[d] == 'upper' else 'L' for d in ('NW', 'NE', 'SW', 'SE'))
    tiles.setdefault(k, im.crop((b['x'], b['y'], b['x'] + 64, b['y'] + 64)))
sheet = Image.new('RGBA', (256, 256))
for i, k in enumerate(PIXELLAB16): sheet.paste(tiles[k], ((i % 4) * 64, (i // 4) * 64))
os.makedirs('art/worldtiles/w1/ov', exist_ok=True)
dst = f'art/worldtiles/w1/ov/{out}.png'; sheet.save(dst)
subprocess.run([sys.executable, 'tools/cutsheet.py', dst], check=True, stdout=subprocess.DEVNULL)
for a in sys.argv[3:]:
    if a.startswith('--tile='):
        tiles['UUUU' if a.endswith('upper') else 'LLLL'].save(f'art/worldtiles/w1/ov/{out}-tile.png')
print(dst)
