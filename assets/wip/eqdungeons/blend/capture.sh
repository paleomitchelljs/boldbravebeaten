# EQ doors blended into their ground: shoot each door's square twice (sprite none; a marker), find the square by the
# difference, crop the clean ground round it (192 x 192: one square left and right, 1.5 up, half below).
#   sh assets/wip/eqdungeons/blend/capture.sh place:letter:name ...
cd "$(dirname "$0")/../../../.."
B=assets/wip/eqdungeons/blend; mkdir -p $B/raw tmp
for d in "$@"; do
  p=${d%%:*}; r=${d#*:}; k=${r%%:*}; n=${r#*:}
  at=$(node -e "
require('./tests/load.js'); const P = globalThis.BBB.Content.world.places['$p']; let at;
P.map.forEach((r, y) => { const x = [...r].indexOf('$k'); if (x >= 0) at = [x, y]; });
const G = globalThis.BBB; const ok = (x, y) => { const c = P.map[y] && [...P.map[y]][x]; if (!c) return false; const d = P.legend[c]; const g = G.Explore.groundOf(d ? d.on || '.' : c); return !d && !(g && (g.wall || g.walk === false)); };
let s; for (const dy of [2, 3]) for (const dx of [0, 1, -1, 2, -2]) if (!s && ok(at[0] + dx, at[1] + dy)) s = [at[0] + dx, at[1] + dy];
console.log(at.join(' ') + ' ' + (s || [at[0], at[1] + 2]).join(' '));")
  set -- $at; x=$1; y=$2; sx=$3; sy=$4
  for spr in none door_cistern; do
    js="BBB.UI.noFog = true; const L = BBB.Content.world.places['$p'].legend['$k']; L.sprite = '$spr'; Game.newGame(BBB.World.presetParty()); Game.world.minutes = 12 * 60; BBB.Explore.enter(Game.world, '$p', {x: $sx, y: $sy}); Game.world.peaceful = true; Game.go('explore');"
    SIZE=1280,900 tools/shot.sh "$B/raw/$n-$spr.png" "$js" >/dev/null 2>&1 || true
  done
  echo "$n $p $k $x,$y stand $sx,$sy"
done
