#!/bin/sh
# Zone book shots (tools/zonebook.js): fog off, the party beside a feature letter; 4:3 crop round it.
#   tools/zonebook-shots.sh OUTDIR [place:letter[:name] ...]   (name: the jpg's name, default the place)
set -e
cd "$(dirname "$0")/.."
out="$1"; shift; mkdir -p "$out" tmp/zb
PY=~/.venvs/worldsim/bin/python
for pl in "$@"; do
  p=${pl%%:*}; k=${pl#*:}; n=$p; case $k in *:*) n=${k#*:}; k=${k%%:*};; esac
  at=$(node -e "
require('./tests/load.js'); const P = globalThis.BBB.Content.world.places['$p']; let at = {x: 2, y: 2};
P.map.forEach((r, y) => { const x = [...r].indexOf('$k'); if (x >= 0) at = {x, y}; });
const ok = (x, y) => P.map[y] && '.∷⊕,_|/'.includes([...P.map[y]][x]);
for (const [dx, dy] of [[0, 2], [0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0], [0, -1]]) if (ok(at.x + dx, at.y + dy)) { at = {x: at.x + dx, y: at.y + dy}; break; }
console.log(at.x + ' ' + at.y);")
  x=${at% *}; y=${at#* }
  js="BBB.UI.noFog = true; Game.newGame(BBB.World.presetParty()); BBB.Explore.enter(Game.world, '$p', {x: $x, y: $y}); Game.world.peaceful = true; Game.go('explore');"
  SIZE=1280,900 tools/shot.sh "tmp/zb/$n.png" "$js" >/dev/null 2>&1 || true
  $PY tools/questcrop.py "tmp/zb/$n.png" "$out/$n.jpg" >/dev/null
  echo "$out/$n.jpg $x,$y"
done
