// Art QA (docs/world/ART-PLAN.md B3): measures of the open world's ground, over every w1 place.
//   node tools/artqa.js [place...] [--json out.json] [--top N]
// Reports:
//   cut corners   corners drawn from a cut sheet (the pair has no sheet of its own: REVISION fault 1), by pair
//   per view      distinct grounds in each 16 x 11 window (step 4; water, roads, paving, walls, cliffs not counted)
//   patches       ground patches (4-connected) under `minPatch` squares; one-square necks
//   raised        cliff-set pieces (mesa, crag, terrace edges; eight-connected) under `minRaised` squares: stumps (A4)
//   props         `propScale` not a whole number (A8)
// Sheet measures (fringe, repeat) are tools/sheetqa.py's.
'use strict';
const path = require('path');
const fs = require('fs');
const repo = path.resolve(__dirname, '..');
process.chdir(repo + '/tests');
require(repo + '/tests/load.js');
const G = globalThis.BBB; G.UI = G.UI || {}; require(repo + '/src/ui/game/tilemap.js');
const Tm = G.UI.Tilemap, places = G.Content.world.places;
const argv = process.argv.slice(2);
const opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const top = +opt('--top', 12), jsonOut = opt('--json', null);
const named = argv.filter((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--')));
const ids = named.length ? named : Object.keys(places).filter((id) => places[id].look && places[id].look.tileset === 'w1');
const minPatch = 8, minRaised = 16, VW = 16, VH = 11, STEP = 4;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const ts = Tm.tileset('w1');
const T = ts.terrains;
const res = (n, k) => { for (let d = T[n], i = 0; d && i < 8; d = d.like ? T[d.like] : null, i++) if (d[k] != null) return d[k]; return null; };
const wet = new Set(ts.raw.wet || []);
const isRoad = (n) => n === 'path' || n === 'lane' || n === 'trail' || n === 'bridge' || /^pave-/.test(n);
const isCliff = (n) => !!(T[n] && (T[n].cliffTiles || res(n, 'cliff')));
const isWall = (n) => n === ts.wall || /^wall_|^fort$|^terr-/.test(n) || !T[n];
const counted = (n) => !wet.has(n) && n !== 'sea' && !isRoad(n) && !isCliff(n) && !isWall(n);

const cutPairs = {}, views = [], small = {}, raisedSmall = {};
let corners = 0, cutCorners = 0, necks = 0, patches = 0, smallPatches = 0;
for (const id of ids) {
  const pl = places[id];
  const w = G.World.create(G.World.presetParty(), { log: false });
  G.Explore.enter(w, id, Object.keys(pl.legend || {}).find((k) => ['stairs', 'drop', 'look', 'read', 'event'].includes(pl.legend[k].kind)) || '<');
  const g = G.Explore.here(w);
  const sc = { w: g.w, h: g.h, cell: (x, y) => G.Explore.peek(w, x, y) };
  const grid = [];
  for (let y = 0; y < g.h; y++) { const row = []; for (let x = 0; x < g.w; x++) row.push(Tm.terrainAt(sc, ts, x, y)); grid.push(row); }
  const at = (x, y) => (x >= 0 && y >= 0 && x < g.w && y < g.h ? grid[y][x] : null);
  // Corners.
  const p = Tm.planTiles(sc, ts, 0, 0, g.w - 1, g.h - 1);
  for (const c of p.corner) {
    if (c.m === 15 || isCliff(c.t)) continue;
    corners++;
    if (!c.cut && !c.foreign) continue;
    cutCorners++;
    const low = [[c.x - 1, c.y - 1], [c.x, c.y - 1], [c.x - 1, c.y], [c.x, c.y]].map(([a, b]) => at(a, b)).filter((t) => t && t !== c.t && T[t] && T[t].rank < T[c.t].rank);
    for (const l of new Set(low)) { const k = `${c.t} / ${l}`; cutPairs[k] = (cutPairs[k] || 0) + 1; }
  }
  // Grounds a view.
  for (let y0 = 0; y0 + VH <= g.h; y0 += STEP) for (let x0 = 0; x0 + VW <= g.w; x0 += STEP) {
    const s = new Set();
    for (let y = y0; y < y0 + VH; y++) for (let x = x0; x < x0 + VW; x++) if (counted(grid[y][x])) s.add(grid[y][x]);
    views.push({ n: s.size, at: `${id} ${x0 + 8},${y0 + 5}`, g: [...s] });
  }
  // Patches and raised blocks (4-connected components).
  const seen = new Uint8Array(g.w * g.h);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const t = grid[y][x];
    if (seen[y * g.w + x]) continue;
    const cliff = isCliff(t) && !/^forest$|^jungle$/.test(t);
    if (!counted(t) && !cliff) continue;
    const q = [[x, y]]; seen[y * g.w + x] = 1; let n = 0;
    while (q.length) {
      const [a, b] = q.pop(); n++;
      for (const [dx, dy] of cliff ? N8 : N4) {
        const xx = a + dx, yy = b + dy;
        if (xx < 0 || yy < 0 || xx >= g.w || yy >= g.h || seen[yy * g.w + xx] || grid[yy][xx] !== t) continue;
        seen[yy * g.w + xx] = 1; q.push([xx, yy]);
      }
    }
    if (cliff) { if (n < minRaised) { raisedSmall[t] = (raisedSmall[t] || 0) + 1; } continue; }
    patches++;
    if (n < minPatch) { smallPatches++; small[t] = (small[t] || 0) + 1; }
  }
  for (let y = 1; y < g.h - 1; y++) for (let x = 1; x < g.w - 1; x++) {
    const t = grid[y][x]; if (!counted(t)) continue;
    const h = at(x - 1, y) === t && at(x + 1, y) === t && at(x, y - 1) !== t && at(x, y + 1) !== t;
    const v = at(x, y - 1) === t && at(x, y + 1) === t && at(x - 1, y) !== t && at(x + 1, y) !== t;
    if (h || v) necks++;
  }
}
const ns = views.map((v) => v.n).sort((a, b) => a - b), q = (f) => ns[Math.min(ns.length - 1, Math.floor(f * ns.length))];
const props = Object.entries(ts.raw.propScale || {}).filter(([, k]) => k !== Math.round(k));
const sortE = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
const report = {
  places: ids.length,
  corners: { total: corners, cut: cutCorners, share: +(cutCorners / Math.max(1, corners)).toFixed(3), pairs: sortE(cutPairs).slice(0, top) },
  perView: { windows: ns.length, median: q(0.5), p90: q(0.9), max: ns[ns.length - 1], worst: views.sort((a, b) => b.n - a.n).slice(0, 5).map((v) => `${v.at} (${v.n}: ${v.g.join(' ')})`) },
  patches: { total: patches, under: smallPatches, minPatch, byGround: sortE(small).slice(0, top), necks },
  raised: { minRaised, under: Object.values(raisedSmall).reduce((a, b) => a + b, 0), byTerrain: sortE(raisedSmall) },
  props: { scaledNotWhole: props.length },
};
console.log(`${report.places} places`);
console.log(`cut corners: ${cutCorners} of ${corners} transition corners (${(report.corners.share * 100).toFixed(1)}%) drawn from a cut sheet; top pairs:`);
for (const [k, n] of report.corners.pairs) console.log(`  ${k}: ${n}`);
console.log(`grounds a ${VW}x${VH} view: median ${report.perView.median}, p90 ${report.perView.p90}, max ${report.perView.max}`);
for (const v of report.perView.worst) console.log(`  ${v}`);
console.log(`patches: ${smallPatches} of ${patches} under ${minPatch} squares; one-square necks ${necks}`);
console.log(`  ${report.patches.byGround.map(([k, n]) => `${k} ${n}`).join(', ')}`);
console.log(`raised blocks under ${minRaised} squares: ${report.raised.under} (${report.raised.byTerrain.map(([k, n]) => `${k} ${n}`).join(', ')})`);
console.log(`props scaled by a fraction: ${props.length}`);
if (jsonOut) fs.writeFileSync(path.resolve(repo, jsonOut), JSON.stringify(report, null, 1));
