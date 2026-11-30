#!/usr/bin/env node
/*
 * The world preview page (World 1.11): worldgen's --json, the reference world beside it, and the phase-1 site
 * register as markers.
 *
 *   node tools/worldgen.js <layout> --json w.json --out <tmp.yaml>
 *   node tools/worldpage.js w.json out.html [--ref notes/bible/gis/preview-ref.json] [--register docs/world/OVERWORLD.md]
 *
 * The reference (raster, rivers, peoples, states, cities) is bible data: local, git-ignored. Template:
 * tools/worldpage.html (`__DATA__`, `__N__`).
 */
'use strict';
const fs = require('fs');
const path = require('path');

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const [jsonPath, outPath] = argv;
if (!jsonPath || !outPath) { console.error('usage: worldpage.js w.json out.html [--ref f] [--register f]'); process.exit(1); }
const W = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const ref = JSON.parse(fs.readFileSync(opt('--ref', 'notes/bible/gis/preview-ref.json'), 'utf8'));
const md = fs.readFileSync(opt('--register', 'docs/world/OVERWORLD.md'), 'utf8');
const N = W.N, SPD = N / W.step;
const REGION = { G: 'grassland', J: 'jungle', H: 'highland', D: 'desert' };

// Register: §2 tables (lon, lat), §3 tiers. Dungeon rows with a range take its first figures.
const section = (h) => { const a = md.indexOf(h); const b = md.indexOf('\n### ', a + 1); return md.slice(a, b < 0 ? undefined : b); };
const tier = {};
for (const line of md.slice(md.indexOf('## 3.'), md.indexOf('## 4.')).split('\n')) {
  const c = line.split('|').map((s) => s.trim());
  if (c.length > 3 && /^(walked|menu|village|hamlet)/.test(c[2])) tier[c[1]] = c[2].split(' ')[0];
}
const sites = [];
const add = (name, lon, lat, kind, minor) => {
  const g = [Math.floor((lon - W.lon0) * SPD), Math.floor((W.lat0 - lat) * SPD)];
  sites.push({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '_'), g, at: [lon, lat], name, kind, minor });
};
for (const h of ['### Cities', '### Towns', '### Dungeons']) {
  for (const line of section(h).split('\n')) {
    const c = line.split('|').map((s) => s.trim());
    if (c.length < 5 || c[1] === 'Place' || /^-+$/.test(c[1]) || c[1] === '#') continue;
    const name = (h === '### Dungeons' ? c[2] : c[1]).replace(/\*\*/g, '');
    const cell = h === '### Dungeons' ? c[3] : c[2];
    const m = cell.match(/(-?\d+(?:\.\d+)?)(?:\.\.-?\d+(?:\.\d+)?)?,\s*(-?\d+(?:\.\d+)?)/);
    if (!m) continue;
    if (h === '### Dungeons') add(name, +m[1], +m[2], 'door', !/^\d/.test(c[1]));
    else add(name, +m[1], +m[2], 'town', tier[name] === 'village' || tier[name] === 'hamlet');
  }
}

const zones = {};
for (const [id, z] of Object.entries(W.zones)) {
  zones[id] = { r: z.r, c: z.c, name: z.name, level: z.level, fam: id, region: REGION[z.region] || z.region, rows: z.rows,
    blurb: z.blurb, legend: z.legend, sites: sites.filter((s) => Math.floor(s.g[0] / N) === z.c && Math.floor(s.g[1] / N) === z.r).map((s) => s.id) };
}
const palette = {};
for (const [k, v] of Object.entries(W.palette)) { const m = k.match(/^(\d+),(\d+)(.*)$/su); palette[m ? `bz_${m[1]}_${m[2]}${m[3]}` : k] = v; }
// The reference's names and river lines are in squares of the grid it was made on (`ref.N`, else 40): rescale.
const f = N / (ref.N || 40), sc = (a, i, j) => a.map((e) => e.map((v, k) => (k === i || k === j ? Math.round(v * f * 10) / 10 : v)));
const R = { ...ref.ref, regions: sc(ref.ref.regions, 2, 3), cities: sc(ref.ref.cities, 1, 2), states: sc(ref.ref.states, 2, 3),
  landmarks: sc(ref.ref.landmarks, 2, 3), volcanoes: sc(ref.ref.volcanoes, 2, 3), lakes: sc(ref.ref.lakes, 2, 3), rivers: sc(ref.ref.rivers, 2, 3) };
const rivers = ref.rivers.map(([x0, y0, x1, y1, s]) => [x0 * f, y0 * f, x1 * f, y1 * f, s]);
const D = { N, cols: W.cols, rows: W.rows, lon0: W.lon0, lat0: W.lat0, step: W.step, RW: ref.RW, RH: ref.RH, palette, zones,
  raster: ref.raster, rivers, sites, ground: ref.ground, stand: [],
  kludges: [
    `Markers: the register (OVERWORLD.md §2-§3) at true coordinates. Squares: dungeon doors; filled squares towns and cities (villages, hamlets small).`,
    `Ground: the sites laid (3.1) at the bible's coordinates, the land fitted round them. Cities walled (fort), towns open; interim buildings until 3.4. Doors marked phase 5 lead nowhere yet.`,
    `Rivers of Strahler order 3 and up (D1b); 64 squares a slot (D1a).`,
    'Sea: drawn with the lake water; no current; terrain classes of §5 (cenote, salt, dune, thorn, snow) not in yet.',
  ],
  home: 'bz_8_8', ref: R };
const tpl = fs.readFileSync(path.join(__dirname, 'worldpage.html'), 'utf8');
fs.writeFileSync(outPath, tpl.replace('__DATA__', () => JSON.stringify(D)).replace(/__N__/g, String(N)));
console.log(`${Object.keys(zones).length} places, ${sites.length} sites -> ${outPath}`);
