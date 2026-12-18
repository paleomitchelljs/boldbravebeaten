// Legend letters of places and where they sit (docs/world/EQ-DUNGEONS.md): node tools/legendlist.js place...
const fs = require('fs'); require('../src/data/yaml.js'); const Y = globalThis.BBB.Yaml;
const P = Y.parse(fs.readFileSync(__dirname + '/../data/places.yaml', 'utf8'));
for (const id of process.argv.slice(2)) {
  const p = P[id]; if (!p) { console.log(id, 'missing'); continue; }
  const at = {}; p.map.forEach((r, y) => [...r].forEach((c, x) => { if (p.legend && p.legend[c]) (at[c] = at[c] || []).push(`${x},${y}`); }));
  console.log(`${id} ${[...p.map[0]].length}x${p.map.length}`);
  for (const [k, v] of Object.entries(p.legend || {})) console.log(`  ${k} ${v.kind} ${(at[k] || ['-']).slice(0, 3).join(' ')} ${(v.label || v.to || '').slice(0, 70)}`);
}
