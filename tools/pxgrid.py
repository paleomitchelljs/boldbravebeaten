# Lays a create_tiles_pro download (DIR/tiles/NAME.zip) out as a 4-column sheet of 64-px cells, DIR/cand/NAME.png, for
# tools/plainvar.py's candidates (NAME.png:i).      python3 tools/pxgrid.py assets/wip/rev [name...]
import sys, glob, io, os, re, zipfile
from PIL import Image
d, want = sys.argv[1], sys.argv[2:]
os.makedirs(d + '/cand', exist_ok=True)
for z in sorted(glob.glob(d + '/tiles/*.zip')):
    n = os.path.basename(z)[:-4]
    if want and n not in want: continue
    Z = zipfile.ZipFile(z); ns = sorted((q for q in Z.namelist() if re.search(r'\d+\.png$', q)), key=lambda q: int(re.findall(r'(\d+)\.png', q)[0]))
    g = Image.new('RGBA', (256, (len(ns) + 3) // 4 * 64))
    for i, q in enumerate(ns): g.paste(Image.open(io.BytesIO(Z.read(q))).convert('RGBA').resize((64, 64), Image.NEAREST), ((i % 4) * 64, (i // 4) * 64))
    g.save(f'{d}/cand/{n}.png'); print(n, len(ns))
