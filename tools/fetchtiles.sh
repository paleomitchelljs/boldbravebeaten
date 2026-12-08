#!/bin/sh
# A get_tiles_pro job's 16 cells into DIR (tile_0.png ... tile_15.png) and a numbered contact sheet DIR/sheet.png.
#   tools/fetchtiles.sh JOB_ID assets/wip/artpass/plainvar/savanna
set -e
id="$1"; dir="$2"; mkdir -p "$dir"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
curl -sfL -o "$tmp/t.zip" "https://api.pixellab.ai/mcp/tiles-pro/$id/download"
unzip -qo -j "$tmp/t.zip" '*.png' -d "$tmp/x"
for f in "$tmp"/x/*.png; do n="$(basename "$f" | grep -o '[0-9]*' | tail -1)"; cp "$f" "$dir/tile_$n.png"; done
~/.venvs/worldsim/bin/python - "$dir" <<'PY'
import sys, os
from PIL import Image, ImageDraw
d = sys.argv[1]; o = Image.new('RGB', (4 * 72, 4 * 72), (30, 30, 30))
for i in range(16):
    f = os.path.join(d, f'tile_{i}.png')
    if os.path.exists(f): o.paste(Image.open(f).convert('RGB').resize((64, 64)), ((i % 4) * 72, (i // 4) * 72))
o = o.resize((o.width * 3, o.height * 3), Image.NEAREST); dr = ImageDraw.Draw(o)
for i in range(16): dr.text(((i % 4) * 216 + 4, (i // 4) * 216 + 4), str(i), fill=(255, 255, 0))
o.save(os.path.join(d, 'sheet.png')); print(os.path.join(d, 'sheet.png'))
PY
