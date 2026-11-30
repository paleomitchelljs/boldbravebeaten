#!/usr/bin/env node
// Squares between each pair of town stamps in assets/world/w1-layout.yaml (plans from assets/world/cities.yaml
// `size`, else `town.side`; other sites 3). Lists pairs closer than `--min` (default 4) edge to edge.
//   node tools/sitegaps.js [--min 4]
'use strict';
const fs = require('fs'), path = require('path'), repo = path.resolve(__dirname, '..');
require(repo + '/src/data/yaml.js');
const Y = globalThis.BBB.Yaml, rd = (f) => Y.parse(fs.readFileSync(path.join(repo, f), 'utf8'));
const L = rd('assets/world/w1-layout.yaml'), C = rd('assets/world/cities.yaml').towns, S = 12.8;
const min = +(process.argv[process.argv.indexOf('--min') + 1] || 4) || 4;
const box = (s) => { const t = s.town || {}; const [w, h] = t.plan && C[t.plan] ? C[t.plan].size : [t.side || 3, t.side || 3]; return { id: s.id, x: s.at[0] * S, y: -s.at[1] * S, w, h }; };
const B = (L.sites || []).filter((s) => s.at).map(box);
for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
  const a = B[i], b = B[j], gx = Math.abs(a.x - b.x) - (a.w + b.w) / 2, gy = Math.abs(a.y - b.y) - (a.h + b.h) / 2, g = Math.max(gx, gy);
  if (g < min) console.log(`${a.id} ${b.id}: ${g.toFixed(1)}`);
}
