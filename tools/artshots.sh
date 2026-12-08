#!/bin/sh
# The art pass's before/after shots: each view in assets/wip/artpass/spots.txt (name place x y), shot at the same
# square, hour and size, fog off, into assets/wip/artpass/shots/<round>/<name>.png. Then a contact sheet per round.
#   tools/artshots.sh before          (all views)        tools/artshots.sh r1 lake coast   (some)
set -e
cd "$(dirname "$0")/.."
round="$1"; shift
out="assets/wip/artpass/shots/$round"; mkdir -p "$out"
grep -v '^#' assets/wip/artpass/spots.txt | { while read -r name place x y; do
  [ -z "$name" ] && continue
  if [ $# -gt 0 ] && ! echo " $* " | grep -q " $name "; then continue; fi
  SIZE="${SIZE:-1280,900}" tools/shot.sh "$out/$name.png" "BBB.UI.noFog = true; Game.newGame(BBB.World.presetParty()); BBB.Explore.enter(Game.world, '$place', {x: $x, y: $y}); Game.world.peaceful = true; Game.go('explore')" >/dev/null &
done; wait; }
ls "$out"
