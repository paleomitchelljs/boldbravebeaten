#!/bin/sh
# A wide view of the open world for looking at layout (fog off, peaceful): PLACE X Y OUT.png [COLS ROWS].
#   tools/bigshot.sh bz_7_8 30 20 out.png 45 31
set -e
cd "$(dirname "$0")/.."
c=${5:-45}; r=${6:-31}
W=$((c * 64 + 80)); H=$((r * 64 + 260))
BUDGET=${BUDGET:-30000} SIZE="$W,$H" tools/shot.sh "$4" "BBB.UI.noFog = true; Object.assign(BBB.CONFIG.game.view, {maxCols: $c, maxRows: $r, maxW: $((c * 64 + 40))}); Game.newGame(BBB.World.presetParty()); BBB.Explore.enter(Game.world, '$1', {x: $2, y: $3}); Game.world.peaceful = true; Game.go('explore')" >/dev/null
# Crop to the map (the stage's canvas): the largest non-background box.
~/.venvs/worldsim/bin/python -I - "$4" <<'PY'
import sys
from PIL import Image
f = sys.argv[1]; im = Image.open(f).convert('RGB'); w, h = im.size; px = im.load()
bg = px[5, h - 5]
def busy(x, y): p = px[x, y]; return sum(abs(p[i] - bg[i]) for i in range(3)) > 30
xs = [x for x in range(0, w, 4) if busy(x, h // 4)]; ys = [y for y in range(0, h, 4) if busy(w // 2, y)]
if xs and ys: im.crop((min(xs), min(ys), max(xs), max(ys))).save(f)
PY
