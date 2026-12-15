# EQ texture -> chunky game swatch, and a style image (ART-IMPROVEMENT.md E). Out: assets/wip/eqbiome/.
#   ~/.venvs/worldsim/bin/python tools/eqswatch.py NAME TEXTURE "HEX HEX ..." [--cell=3] [--lift=1.0]  [--crop=1.0] (top-left share of the texture per tile) [--ref flat|shore|cliff|FILE]
# TEXTURE: a path, or zone:tex_NN (synopsis img). Palette: the zone region's swatches (eqsynopsis.py json).
# Swatch: texture box-shrunk so one sample = CELL px (3: 3x3 clusters, features under 12 px), mapped to the
# palette (lifted by --lift), tiled 4x4 into 256 px. Style image: the reference (left 256) beside it (right 256).
import os, sys
from PIL import Image
SRC = os.path.expanduser('~/Dropbox/Personal/eq/zones/synopses'); D = 'assets/wip/eqbiome/'
opt = {a.split('=')[0][2:]: a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--') and '=' in a}
args = [a for a in sys.argv[1:] if not a.startswith('--')]
if '--ref' in sys.argv: opt['ref'] = sys.argv[sys.argv.index('--ref') + 1]; args.remove(opt['ref'])
name, tex, pal = args[0], args[1], args[2].split()
cell, lift = int(opt.get('cell', 3)), float(opt.get('lift', 1.0))
if ':' in tex:
    z, t = tex.split(':'); d = next(f'{SRC}/{e}/{z}' for e in ('classic', 'kunark', 'velious') if os.path.isdir(f'{SRC}/{e}/{z}'))
    tex = f'{d}/img/{t}.png'
im = Image.open(tex).convert("RGB")
crop = float(opt.get("crop", 1.0)); im = im.crop((0, 0, int(im.width * crop), int(im.height * crop)))
n = 64 // cell + (64 % cell > 0)                       # samples across one 64-px tile
small = im.resize((n, n), Image.BOX)
cols = [tuple(min(255, int(int(h[i:i + 2], 16) * lift)) for i in (0, 2, 4)) for h in pal]
p = Image.new('P', (1, 1)); p.putpalette(sum(cols, ()) + (0, 0, 0) * (256 - len(cols)))
q = small.quantize(palette=p, dither=Image.Dither.NONE).convert('RGB')
tile = q.resize((n * cell, n * cell), Image.NEAREST).crop((0, 0, 64, 64))
sw = Image.new('RGB', (256, 256))
for i in range(4):
    for j in range(4): sw.paste(tile, (i * 64, j * 64))
ref = opt.get('ref', 'flat'); rf = ref if os.path.exists(ref) else f'assets/wip/overhaul/ref-{ref}.png'
out = Image.new('RGB', (512, 256)); out.paste(Image.open(rf).convert('RGB').crop((0, 0, 256, 256)), (0, 0)); out.paste(sw, (256, 0))
os.makedirs(D + 'style', exist_ok=True); tile.save(f'{D}style/{name}-tile.png'); out.save(f'{D}style/{name}.png')
print(f'{D}style/{name}.png')
