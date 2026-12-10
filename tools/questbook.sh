#!/bin/sh
# Quest booklets (docs/world/questbooks/README.md): shoot the pictures, crop them, build the PDFs.
#   tools/questbook.sh            (all shots, then all PDFs)
#   tools/questbook.sh pdf        (PDFs only)       tools/questbook.sh shots c3 g6   (some shots)
# Each shot: name place x y [battle encounter]. Explore shots: fog off, the party at the square. Battle shots start the
# place's encounter there. Shots run three at a time (headless Chrome is slow; more hang).
set -e
cd "$(dirname "$0")/.."
PY=~/.venvs/worldsim/bin/python
book=docs/world/questbooks; raw=tmp/questbook; mkdir -p "$raw" "$book/img"
SHOTS='
cellars-1 bz_8_8 57 51
cellars-2 mill_cellars 5 6
cellars-3 mill_cellars 16 13 boss
cellars-4 mill_cellars 8 3
cellars-5 karvar_shrines 7 11
cellars-6 karvar_shrines 5 5
cellars-7 karvar_breach 9 7
cellars-8 bz_8_8 55 50
den-1 bz_7_10 7 54
den-2 bz_7_10 16 52
den-3 bz_7_10 11 59
den-4 hr_den 4 5
den-5 hr_den 36 15
den-6 hr_den 37 6 iirajou
den-7 hr_den 38 18
debt-1 bz_7_9 41 26
debt-2 bz_7_9 9 14
debt-3 orc_mines 17 12
debt-4 orc_mines 26 19 pens
debt-5 orc_mines 8 7
debt-6 orc_castle 44 22
debt-7 orc_castle 27 9
debt-cover bz_7_9 22 23
'
shoot() { # name place x y [enc]
  js="BBB.UI.noFog = true; Game.newGame(BBB.World.presetParty()); BBB.Explore.enter(Game.world, '$2', {x: $3, y: $4}); Game.world.peaceful = true; Game.go('explore');"
  [ -n "$5" ] && js="$js const sp = Object.assign({name: 'fight'}, BBB.Content.world.places['$2'].encounters['$5']); Game.startBattle(sp, {ctx: {}});"
  SIZE=1280,900 tools/shot.sh "$raw/$1.png" "$js" >/dev/null
  if [ -n "$5" ]; then $PY tools/questcrop.py "$raw/$1.png" "$book/img/$1.jpg" battle 0 0 245,104,757,488
  else $PY tools/questcrop.py "$raw/$1.png" "$book/img/$1.jpg"; fi
}
if [ "$1" != pdf ]; then
  [ "$1" = shots ] && shift
  n=0
  echo "$SHOTS" | { while read -r name place x y enc; do
    [ -z "$name" ] && continue
    if [ $# -gt 0 ] && ! echo " $* " | grep -q " $name "; then continue; fi
    shoot "$name" "$place" "$x" "$y" "$enc" &
    n=$((n + 1)); [ $((n % 3)) -eq 0 ] && wait
  done; wait; }
  # Covers reuse a page's picture unless shot on their own.
  cp "$book/img/cellars-4.jpg" "$book/img/cellars-cover.jpg"
  cp "$book/img/den-1.jpg" "$book/img/den-cover.jpg"
fi
export PATH=/Library/TeX/texbin:$PATH
cd "$book"
for t in cellars den debt; do latexmk -pdf -interaction=nonstopmode -quiet "$t.tex" >/dev/null && echo "$book/$t.pdf"; done
latexmk -c >/dev/null 2>&1 || true
