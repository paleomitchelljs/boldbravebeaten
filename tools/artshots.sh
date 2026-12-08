#!/bin/sh
# The art pass's before/after shots: each view in assets/wip/artpass/spots.txt (name place x y), shot at the same
# square, hour and size, fog off, into assets/wip/artpass/shots/<round>/<name>.png. Then a contact sheet per round.
#   tools/artshots.sh before          (all views)        tools/artshots.sh r1 lake coast   (some)
#   tools/artshots.sh r1-dusk --hour=18:30 [names]   (that hour of day 1, fog on; ART-IMPROVEMENT.md S4)
set -e
cd "$(dirname "$0")/.."
round="$1"; shift
fog="BBB.UI.noFog = true;"; hour=""
case "$1" in --hour=*)
  h="${1#--hour=}"; shift; fog="BBB.UI.noFog = false;"
  hour="Game.world.minutes = Math.floor(Game.world.minutes / 1440) * 1440 + Number('${h%%:*}') * 60 + Number('${h##*:}');" ;;
esac
out="assets/wip/artpass/shots/$round"; mkdir -p "$out"
grep -v '^#' assets/wip/artpass/spots.txt | { while read -r name place x y; do
  [ -z "$name" ] && continue
  if [ $# -gt 0 ] && ! echo " $* " | grep -q " $name "; then continue; fi
  SIZE="${SIZE:-1280,900}" tools/shot.sh "$out/$name.png" "$fog Game.newGame(BBB.World.presetParty()); BBB.Explore.enter(Game.world, '$place', {x: $x, y: $y}); Game.world.peaceful = true; $hour Game.go('explore')" >/dev/null &
done; wait; }
ls "$out"
