#!/bin/sh
# ART-PLAN pilot shots: each view of spots.txt as a 24 x 16 wide shot (COLS, ROWS) into shots/<round>/<name>.png, one at a time
# (side by side they starve each other).
#   assets/wip/artplan/shoot.sh ROUND [names...]      Extra JS before the game starts: PRE='...' (a render flag).
set -e
cd "$(dirname "$0")/../../.."
round="$1"; shift
out="assets/wip/artplan/shots/$round"; mkdir -p "$out"
n=0
grep -v '^#' assets/wip/artplan/spots.txt | { while read -r name place x y size; do
  [ -z "$name" ] && continue
  if [ $# -gt 0 ] && ! echo " $* " | grep -q " $name "; then continue; fi
  c=${COLS:-24}; r=${ROWS:-16}; W=$((c * 64 + 80)); H=$((r * 64 + 260))
  view="Object.assign(BBB.CONFIG.game.view, {maxCols: $c, maxRows: $r, maxW: $((c * 64 + 40))});"
  [ "$size" = small ] && { W=1280; H=900; view=""; }
  BUDGET=${BUDGET:-8000} SIZE="$W,$H" perl -e 'alarm shift; exec @ARGV' ${LIMIT:-120} tools/shot.sh "$out/$name.png" "${PRE:-} BBB.UI.noFog = true; $view Game.newGame(BBB.World.presetParty()); BBB.Explore.enter(Game.world, '$place', {x: $x, y: $y}); Game.world.peaceful = true; Game.go('explore')" >/dev/null 2>&1 || true
  [ -s "$out/$name.png" ] || echo "$name: no shot (timed out or failed)"
  pkill -f "virtual-time-budget" 2>/dev/null || true
done; }
ls "$out"
