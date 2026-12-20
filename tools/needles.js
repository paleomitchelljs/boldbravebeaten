// Needles (ART-IMPROVEMENT.md G3): one-square-wide runs of a ground between two squares of another on the same axis,
// in the open-world places. Cliffs and land between waters are the faults (a corner set can't draw them cleanly);
// rivers, roads and streets are one wide by design and are only counted. node tools/needles.js [place...] [--all]
const path = require('path');
const repo = path.resolve(__dirname, '..');
process.chdir(repo + '/tests');
require(repo + '/tests/load.js');
const G = globalThis.BBB; G.UI = G.UI || {}; require(repo + '/src/ui/game/tilemap.js');
const Tm = G.UI.Tilemap, places = G.Content.world.places;
const args = process.argv.slice(2), all = args.includes('--all');
const ids = args.filter((a) => !a.startsWith('--')).length ? args.filter((a) => !a.startsWith('--')) : Object.keys(places).filter((id) => places[id].look && places[id].look.tileset === 'w1');
const sum = {};
for (const id of ids) {
  const pl = places[id];
  const w = G.World.create(G.World.presetParty(), { log: false });
  G.Explore.enter(w, id, Object.keys(pl.legend || {}).find((k) => ['stairs', 'drop', 'look', 'read', 'event'].includes(pl.legend[k].kind)) || '<');
  const g = G.Explore.here(w);
  const sc = { w: g.w, h: g.h, cell: (x, y) => G.Explore.peek(w, x, y) };
  const ts = Tm.tileset(pl.look.tileset), wet = ['water', 'river', 'swampwater', 'sea', 'shallows'];
  const T = (x, y) => (x < 0 || y < 0 || x >= g.w || y >= g.h ? null : Tm.terrainAt(sc, ts, x, y));
  const kind = (t) => { const d = ts.terrains[t] || {}; return d.cliffTiles ? 'cliff' : wet.includes(t) ? 'water' : 'land'; };
  const hits = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const t = T(x, y); if (!t) continue;
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const a = T(x - dx, y - dy), b = T(x + dx, y + dy);
      if (!a || !b || a === t || b === t) continue;
      const k = kind(t), ka = kind(a), kb = kind(b);
      // A fault: a cliff one wide, or land one wide between waters. Else (a road, a stream): counted only.
      const fault = k === 'cliff' || (k === 'land' && ka === 'water' && kb === 'water');
      const key = fault ? `${t} (${k})` : `${t} between ${a}/${b}`;
      sum[key] = (sum[key] || 0) + 1;
      if (fault) hits.push(`${t}@${x},${y}${dx ? ' E-W' : ' N-S'}`);
    }
  }
  if (hits.length) console.log(`${id}: ${hits.length} fault(s)  ${hits.slice(0, 6).join('  ')}${hits.length > 6 ? ' ...' : ''}`);
}
console.log('\nBy kind (faults: "(cliff)", "(land)"):');
for (const [k, n] of Object.entries(sum).sort((a, b) => b[1] - a[1])) if (all || / \((cliff|land)\)$/.test(k)) console.log(`  ${n}\t${k}`);
