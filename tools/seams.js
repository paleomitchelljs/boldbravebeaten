#!/usr/bin/env node
// Ground seams of the open world (docs/world/ART-REVISION.md T1): pairs of grounds that touch with no sheet drawn over
// one another, and how many grounds a view holds.
//   node tools/seams.js [--data data/outdoors.yaml] [--top 25] [--json] [place...]
// A pair has a sheet when one ground's sheets (`over`, `also`, a cliff's too) are drawn over the other. A ground with a
// `clean` sheet (tools/cleanedge.py) meets any ground listed before it; a shore's cut sheet, any water. Cliffs, walls
// and moving water draw themselves and are left out (`--cliffs` counts them).
'use strict';
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv.splice(i, 2)[1] : d; };
const has = (k) => { const i = argv.indexOf(k); return i >= 0 ? !!argv.splice(i, 1) : false; };
function census(G, places, o = {}) {
  const Tm = G.UI.Tilemap, GROUND = G.CONFIG.game.ground;
  const VW = 16, VH = 11, pairs = {}, views = [], per = {}; let edges = 0, bad = 0; const bare = {};   // bare: grounds with no terrain in the tileset (a flat colour)
  for (const [id, pl] of Object.entries(places)) {
    if (!pl.map || !pl.look || !pl.look.tileset) continue;
    const ts = Tm.tileset(pl.look.tileset), W = pl.map[0].length, H = pl.map.length;
    // A letter's ground: its own, or the ground its legend entry stands on.
    const memo = {};
    const letter = (ch) => { if (ch in memo) return memo[ch];
      let gr = GROUND[ch]; const d = (pl.legend || {})[ch];
      if (d) gr = GROUND[d.on] || null;
      if (gr && gr.under) gr = GROUND[gr.under] || null;
      const t = gr && ts.terrains[gr.tile]; if (gr && gr.tile && !t && !gr.rise) (bare[gr.tile] = bare[gr.tile] || new Set()).add(id); return (memo[ch] = t ? (t.as || t.name) : null); };
    const rows = pl.map.map((r) => [...r].map(letter)), at = (x, y) => (rows[y] || [])[x];
    const flat = (n) => { const t = n && ts.terrains[n]; return t && (o.cliffs || (!t.cliffTiles && !t.anim)) ? t : null; };
    const joins = (a, b) => { const hi = a.rank > b.rank ? a : b, lo = hi === a ? b : a; if (hi.cleanSheet) return true; const w = ts.raw.wet || []; if (w.includes(a.name) || w.includes(b.name)) return hi.sheets.some((s) => w.includes(s.over) && s.cut); return a.sheets.some((s) => s.over === b.name) || b.sheets.some((s) => s.over === a.name); };
    per[id] = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const a = flat(at(x, y)), b = flat(at(x + dx, y + dy)); if (!a || !b || a === b) continue;
      edges++; if (joins(a, b)) continue;
      bad++; per[id]++;
      const k = [a, b].sort((p, q) => p.rank - q.rank).map((t) => t.name).join('/');
      const p = pairs[k] = pairs[k] || { n: 0, eg: [] }; p.n++; if (p.eg.length < 3 && (!p.eg.length || !p.eg[p.eg.length - 1].startsWith(id + ' '))) p.eg.push(`${id} ${x},${y}`);
    }
    // Grounds a view, road and water not counted.
    for (let y = 0; y + VH <= H; y += 4) for (let x = 0; x + VW <= W; x += 4) {
      const s = new Set(); for (let j = 0; j < VH; j++) for (let i = 0; i < VW; i++) { const n = at(x + i, y + j), t = flat(n); if (t && !['path', 'trail', 'lane', 'shallows'].includes(n) && !(ts.raw.wet || []).includes(n)) s.add(n); }
      views.push({ id, x: x + 8, y: y + 5, n: s.size, s: [...s] });
    }
  }
  views.sort((a, b) => b.n - a.n);
  const q = (f) => (views.length ? views[Math.floor((views.length - 1) * (1 - f))].n : 0);
  return { edges, bad, bare: Object.entries(bare).map(([n, ids]) => `${n} (${[...ids].slice(0, 3).join(', ')})`), pairs: Object.entries(pairs).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => ({ pair: k, n: v.n, eg: v.eg })), per, views: { median: q(0.5), p90: q(0.9), max: q(1), worst: views.slice(0, 8) } };
}
module.exports = { census };
if (require.main === module) {
  const data = opt('--data'), top = +opt('--top', 25), json = has('--json'), cliffs = has('--cliffs');
  process.chdir(repo + '/tests'); require(repo + '/tests/load.js');
  const G = globalThis.BBB; G.UI = G.UI || {}; require(repo + '/src/ui/game/tilemap.js'); process.chdir(repo);
  const out = G.Yaml.parse(fs.readFileSync(path.resolve(repo, data || 'data/outdoors.yaml'), 'utf8')), all = out.places || out;
  const pl = argv.length ? Object.fromEntries(argv.map((a) => [a, all[a]])) : all;
  const c = census(G, pl, { cliffs });
  if (json) console.log(JSON.stringify(c, null, 1));
  else {
    console.log(`${c.bad} of ${c.edges} ground edges have no sheet for their pair (${Math.round(100 * c.bad / (c.edges || 1))}%), ${c.pairs.length} pairs`);
    if (c.bare.length) console.log(`no terrain in the tileset, drawn a flat colour: ${c.bare.join('; ')}`);
    for (const p of c.pairs.slice(0, top)) console.log(`  ${String(p.n).padStart(5)}  ${p.pair}  e.g. ${p.eg.join('  ')}`);
    console.log(`grounds a view (16x11): median ${c.views.median}, p90 ${c.views.p90}, max ${c.views.max}`);
    for (const v of c.views.worst) console.log(`  ${v.n}  ${v.id} ${v.x},${v.y}  ${v.s.join(' ')}`);
  }
  process.exitCode = c.bad ? 1 : 0;
}
