// Clears the last undrawable wall corners squarewalls leaves (docs/world/EQ-DUNGEONS.md): for each, tries up to three
// flips in the 4x4 squares round it, wall <-> the window's other ground (never a legend square), keeping the set that
// cuts the place's count most without cutting any open square off from the rest. Prints the new rows.
//   node tools/wallfix.js <place>
const path = require('path');
const repo = path.resolve(__dirname, '..');
process.chdir(repo + '/tests');
require(repo + '/tests/load.js');
const G = globalThis.BBB; G.UI = G.UI || {}; require(repo + '/src/ui/game/tilemap.js');
const Tm = G.UI.Tilemap, id = process.argv[2], pl = G.Content.world.places[id];
const rows = pl.map.map((r) => [...r]), H = rows.length, W = rows[0].length, ts = Tm.tileset(pl.look.tileset);
const legend = pl.legend || {};
const gOf = (ch) => { const d = legend[ch]; return G.Explore.groundOf(d ? d.on || (pl.look && pl.look.ground) || '.' : ch); };
const open = (ch) => ch !== '#' && ch !== ' ' && !((gOf(ch) || {}).wall);
const entry = Object.keys(legend).find((k) => ['stairs', 'drop', 'look', 'read', 'event'].includes(legend[k].kind)) || '<';
const misfits = () => {
  pl.map = rows.map((r) => r.join(''));
  const w = G.World.create(G.World.presetParty(), { log: false });
  G.Explore.enter(w, id, entry);
  const g = G.Explore.here(w);
  const sc = { w: g.w, h: g.h, cell: (x, y) => G.Explore.peek(w, x, y), misfits: true };
  return Tm.planTiles(sc, ts, 0, 0, g.w - 1, g.h - 1).misfit || [];
};
const reach = () => {
  const start = []; rows.forEach((r, y) => r.forEach((c, x) => { if (legend[c] && legend[c].kind === 'stairs') start.push([x, y]); }));
  const seen = new Set(start.map(([x, y]) => x + ',' + y)), q = [...start];
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, k = a + ',' + b; if (a >= 0 && a < W && rows[b] && open(rows[b][a]) && !seen.has(k)) { seen.add(k); q.push([a, b]); } } }
  return seen;
};
const stand = (ch) => ch !== undefined && open(ch) && (gOf(ch) || {}).walk !== false;
const diags = () => { let n = 0; for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
  const a = stand(rows[y][x]), b = stand(rows[y][x + 1]), c = stand(rows[y + 1][x]), d = stand(rows[y + 1][x + 1]);
  if ((a && d && !b && !c) || (b && c && !a && !d)) n++; } return n; };
let bad = misfits(); const before = bad.length;
for (let pass = 0; pass < 3 && bad.length; pass++) {
  for (const m of bad.slice()) {
    const cells = [];
    for (let y = m.y - 2; y <= m.y + 1; y++) for (let x = m.x - 2; x <= m.x + 1; x++) if (y > 0 && x > 0 && y < H - 1 && x < W - 1 && !legend[rows[y][x]]) cells.push([x, y]);
    const cnt = {}; cells.forEach(([x, y]) => { const c = rows[y][x]; if (c !== '#') cnt[c] = (cnt[c] || 0) + 1; });
    const other = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || '.';
    const r0 = reach(), n0 = misfits().length, d0 = diags();
    let best = null;
    const tryFlip = (set) => {
      const saved = set.map(([x, y]) => rows[y][x]);
      set.forEach(([x, y]) => { rows[y][x] = rows[y][x] === '#' ? other : '#'; });
      const n = misfits().length; let ok = n < n0 && (!best || n < best.n) && diags() <= d0;
      if (ok) { const r1 = reach(); for (const k of r0) { const [x, y] = k.split(',').map(Number); if (open(rows[y][x]) && !r1.has(k)) { ok = false; break; } } }
      if (ok) best = { n, set: set.map(([x, y]) => [x, y]) };
      set.forEach(([x, y], i) => { rows[y][x] = saved[i]; });
    };
    for (let i = 0; i < cells.length; i++) { tryFlip([cells[i]]); for (let j = i + 1; j < cells.length; j++) { tryFlip([cells[i], cells[j]]); if (!best) for (let k = j + 1; k < cells.length; k++) tryFlip([cells[i], cells[j], cells[k]]); } }
    if (best) best.set.forEach(([x, y]) => { rows[y][x] = rows[y][x] === '#' ? other : '#'; });
  }
  bad = misfits();
}
console.log(`${id}: ${before} -> ${bad.length} corners no tile fits`);
console.log(rows.map((r) => `    - "${r.join('')}"`).join('\n'));
