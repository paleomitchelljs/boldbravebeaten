#!/bin/sh
# The R4 rounds: r0 the committed art of 2026-12-22 (art/worldtiles/w1r0, local) without macro; r1 ground-pure cuts
# without macro; r3 cuts and macro. Extra rounds by name: r2 compositor (with macro), r5 r3 in the master palette
# (art/worldtiles/w1pal from tools/palette.py map, local); r6, r7: r3, r2 after the worldgen shape fixes (W2, W3).
set -e
cd "$(dirname "$0")"
NOMAC="BBB.Content.world.tilesets.w1.macro = null;"
for r in ${@:-r0 r1 r3}; do
  case $r in
    r0) PRE="$NOMAC BBB.Content.world.tilesets.w1.dir = 'art/worldtiles/w1r0/';" ./shoot.sh r0 ;;
    r1) PRE="$NOMAC" ./shoot.sh r1 ;;
    r3) PRE="" ./shoot.sh r3 ;;
    r5) PRE="BBB.Content.world.tilesets.w1.dir = 'art/worldtiles/w1pal/';" ./shoot.sh r5 ;;
    r6) PRE="" ./shoot.sh r6 ;;
    r7) PRE="BBB.Content.world.tilesets.w1.compose = {keep: ['path', 'lane', 'trail', 'bridge', 'pave-*']};" ./shoot.sh r7 ;;
    r2) PRE="BBB.Content.world.tilesets.w1.compose = {keep: ['path', 'lane', 'trail', 'bridge', 'pave-*']};" ./shoot.sh r2 ;;
  esac
done
