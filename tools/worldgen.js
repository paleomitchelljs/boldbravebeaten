#!/usr/bin/env node
// Builds the outdoor places of an open world from a world raster and a layout (assets/world/*-layout.yaml):
// one place per land slot of a grid laid over the raster, every walkable square that meets one across a shared edge a
// way across, the layout's sites stamped on, roads between them, and the places written to data/outdoors.yaml.
// It also writes a gap report (what the art still lacks) beside the layout.
//   node tools/worldgen.js assets/world/w1-layout.yaml [--preview out.ppm] [--json out.json] [--out data/outdoors.yaml] [--census]
// The world named by the layout is content: this tool names none.
//
// Every place draws from one tileset, so land runs on across a place's edge as it lies: each square's ground is its
// region's (the layout's `regions`: grassland, jungle, desert, by the raster's biome, the jungle's edge dappled into the
// grassland's over a few squares), not its place's. Forest and jungle are canopy in whole masses (no lone stands) with
// open woods of single trees round them; grassland is grass, dry grass and a few trees.
'use strict';
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const layoutPath = path.resolve(argv[0] || 'assets/world/w1-layout.yaml');
const outPath = path.resolve(opt('--out') || path.join(repo, 'data/outdoors.yaml'));
process.chdir(repo + '/tests');
require(repo + '/tests/load.js');
const G = globalThis.BBB; G.UI = G.UI || {}; require(repo + '/src/ui/game/tilemap.js');
process.chdir(repo);
const Tm = G.UI.Tilemap;
const L = G.Yaml.parse(fs.readFileSync(layoutPath, 'utf8'));
const GROUND = G.CONFIG.game.ground;
const RG = L.regions;                          // region -> {chars, look, scatter}

// ---- Randomness and noise (seeded, so a layout always builds the same world) -----------------------------------
const SEED = L.seed || 1;
const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + (s + SEED) * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const smooth = (t) => t * t * (3 - 2 * t);
function vnoise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s, oct = 3) => { let t = 0, amp = 1, f = 1, norm = 0; for (let o = 0; o < oct; o++) { t += vnoise(x * f, y * f, s + o * 17) * amp; norm += amp; amp *= 0.5; f *= 2; } return t / norm; };

// ---- The raster --------------------------------------------------------------------------------------------------
const csv = fs.readFileSync(path.resolve(repo, L.cells), 'utf8').trim().split('\n');
const hdr = csv[0].split(',');
const cells = new Map();
for (const line of csv.slice(1)) {
  const v = line.split(','), o = {};
  hdr.forEach((h, i) => { o[h] = v[i] === undefined ? '' : v[i].replace(/"/g, ''); });
  for (const k of ['row', 'col', 'land', 'strahler', 'flow_to', 'lake', 'swamp']) o[k] = +o[k] || 0;
  for (const k of ['lon', 'lat', 'elev', 'relief', 'q', 'arid', 'temp']) o[k] = +o[k] || 0;
  if (o.flow_to === 0 && v[hdr.indexOf('flow_to')] === '-1') o.flow_to = -1;
  cells.set(o.row * 720 + o.col, o);
}
const cellIdx = (lon, lat) => Math.floor((90 - lat) / 0.5) * 720 + Math.floor((lon + 180) / 0.5);
// The continent: land joined to the layout's seed cell.
const continent = new Set();
{
  const s = cellIdx(L.continent[0], L.continent[1]); const q = [s]; continent.add(s);
  while (q.length) { const k = q.pop(); const c = cells.get(k); for (const d of [720, -720, 1, -1]) { const n = k + d, nc = cells.get(n); if (nc && nc.land && !continent.has(n) && Math.abs(nc.col - c.col) <= 1) { continent.add(n); q.push(n); } } }
}
// Each cell's share of jungle, desert and forest over itself and its eight neighbours (land only): smooth fields, so a
// region's edge wanders over a band of squares rather than following the raster's half-degree steps.
for (const k of continent) {
  const c = cells.get(k); let n = 0, j = 0, d = 0, f = 0;
  for (const dk of [0, 1, -1, 720, -720, 721, 719, -721, -719]) { const o = continent.has(k + dk) ? cells.get(k + dk) : null; if (!o) continue; n++; j += o.biome === 'J'; d += o.biome === 'D'; f += o.biome === 'F'; }
  c.jS = j / n; c.dS = d / n; c.fS = f / n;
}
// Where swamp may lie (`terrain.swamp`): low, flat land that is wet (rain beyond what the sun takes up) or on a big
// river. (The cells' own swamp flag is set on their lakes, and read as swamp it ringed every lake with marsh, the
// highland's too.)
const TER = L.terrain || {}, RELF = TER.relief || {}, UP = TER.upland || {}, SCARP = TER.scarp || {}, SWP = TER.swamp || {}, ARID = TER.arid || {}, STREAM = TER.streams || {};
for (const k of continent) {
  const c = cells.get(k);
  let big = 0; for (const dk of [0, 1, -1, 720, -720, 721, 719, -721, -719]) { const o = continent.has(k + dk) ? cells.get(k + dk) : null; if (o) big = Math.max(big, o.strahler); }
  c.wetS = c.elev < (SWP.below ?? 0.2) && c.relief < (SWP.relief ?? 0.3) && (c.arid > (SWP.wet ?? 1) || big >= (SWP.river ?? 3)) ? 1 : 0;
}
const landAt = (lon, lat) => { const k = cellIdx(lon, lat); return continent.has(k) ? cells.get(k) : null; };
// The region plan (docs/world/region_plan.tex; the layout's `plan:`): a terrain type for each cell (tools/w1plan.py). A
// square's type sets its region and, after the bands, its open ground: one fill and at most one patch ground in broad
// blobs, so a view holds few grounds and they agree (no grass on the lava).
const PLAN = L.plan || null, PTYPES = PLAN ? Object.keys(PLAN.types) : [];
const planCells = new Map();
if (PLAN) for (const line of fs.readFileSync(path.resolve(repo, PLAN.cells), 'utf8').trim().split('\n').slice(1)) {
  const [lo, la, ty] = line.split(','); const ti = PTYPES.indexOf(ty); if (ti >= 0) planCells.set(cellIdx(+lo, +la), ti);
}
// The type at a point: its cell's, else the commonest of the eight round it (a coast's sea cell).
const planAt = (lon, lat) => {
  const k = cellIdx(lon, lat); if (planCells.has(k)) return planCells.get(k);
  const n = {}; for (const d of [1, -1, 720, -720, 721, 719, -721, -719]) { const t = planCells.get(k + d); if (t != null) n[t] = (n[t] || 0) + 1; }
  const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; return best ? +best[0] : -1;
};
// A value interpolated between cell centres (smooth fields for relief and the regions).
function field(lon, lat, key) {
  const x = (lon + 180) / 0.5 - 0.5, y = (90 - lat) / 0.5 - 0.5, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const v = (r, c) => { const k = r * 720 + c; return continent.has(k) ? cells.get(k)[key] : 0; };
  return v(iy, ix) * (1 - fx) * (1 - fy) + v(iy, ix + 1) * fx * (1 - fy) + v(iy + 1, ix) * (1 - fx) * fy + v(iy + 1, ix + 1) * fx * fy;
}
// The same over land cells only (a climate, which the sea beyond the coast must not dilute).
function landField(lon, lat, key) {
  const x = (lon + 180) / 0.5 - 0.5, y = (90 - lat) / 0.5 - 0.5, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  let sw = 0, sv = 0;
  for (const [r, c, w] of [[iy, ix, (1 - fx) * (1 - fy)], [iy, ix + 1, fx * (1 - fy)], [iy + 1, ix, (1 - fx) * fy], [iy + 1, ix + 1, fx * fy]]) {
    const k = r * 720 + c; if (!continent.has(k) || w <= 0) continue; sw += w; sv += w * cells.get(k)[key];
  }
  return sw ? sv / sw : 0;
}

// ---- The grid ------------------------------------------------------------------------------------------------------
const { lon0, lat0, step, cols, rows, size: N } = L.grid;
const spd = N / step;                         // squares a degree
const GW = cols * N, GH = rows * N;
const toG = (lon, lat) => [Math.floor((lon - lon0) * spd), Math.floor((lat0 - lat) * spd)];
const lonOf = (gx) => lon0 + (gx + 0.5) / spd, latOf = (gy) => lat0 - (gy + 0.5) / spd;
const slotOf = (gx, gy) => [Math.floor(gy / N), Math.floor(gx / N)];
const slotKey = (r, c) => r + ',' + c;
const land = {};
for (const k of continent) { const c = cells.get(k); const [gx, gy] = toG(c.lon, c.lat); const [r, cc] = slotOf(gx, gy); if (r < 0 || cc < 0 || r >= rows || cc >= cols) continue; const s = (land[slotKey(r, cc)] = land[slotKey(r, cc)] || { n: 0, b: {} }); s.n++; s.b[c.biome] = (s.b[c.biome] || 0) + 1; }
const sites = (L.sites || []).map((s) => Object.assign({}, s, { g: toG(s.at[0], s.at[1]) }, s.town ? (s.town.plan ? makePlan(s) : makeTown(s)) : {}));
for (const s of sites) s.slot = slotOf(s.g[0], s.g[1]);
const included = new Set(Object.keys(land).filter((k) => land[k].n >= (L.minLand || 1)));
for (const s of sites) included.add(slotKey(...s.slot));
const zones = {};
for (const k of included) {
  const [r, c] = k.split(',').map(Number);
  const b = (land[k] || { b: { G: 1 } }).b, dom = Object.entries(b).sort((x, y) => y[1] - x[1])[0][0];
  const over = (L.slots || {})[k] || {};
  zones[k] = { r, c, key: k, id: `${L.prefix}${r}_${c}`, over, dom, biomes: b, land: (land[k] || {}).n || 0 };
}
const zoneAt = (gx, gy) => (gx < 0 || gy < 0 || gx >= GW || gy >= GH) ? null : zones[slotKey(...slotOf(gx, gy))] || null;

// ---- Terrain classes and regions over the whole world -----------------------------------------------------------------
// One class a square first (ocean, lake, river, swamp, ground, dry, woods, forest, hill, mountain, ledge, summit, sand,
// road, bridge, ford) and its region (G grassland and temperate forest, J jungle, D desert); letters come after.
const CLS = new Array(GW * GH).fill('ocean');
const REG = new Array(GW * GH).fill('G');
const RIM = new Uint8Array(GW * GH);          // a caldera's rim (its rock is the rim's, not the mountains')
const PLAIN = new Uint8Array(GW * GH);        // a town's margin: later passes leave it plain ground
const FIX = new Uint8Array(GW * GH);          // stamped: later passes leave it
const ELEV = new Float32Array(GW * GH);       // height (km) with the upland's noise, as the classes were decided by
const FROST = new Uint8Array(GW * GH);        // above the Frost Line (a `bands` frost rule laid it)
const CH = new Array(GW * GH).fill(null);     // letters, once decided
const PLANT = new Int8Array(GW * GH).fill(-1); // the plan's type (index into PTYPES), -1 none
const I = (x, y) => y * GW + x;
const WARP = 0.35, WF = 0.8;                  // degrees of warp, and its wavelength in degrees
for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
  const z = zoneAt(gx, gy); if (!z) continue;
  const lon = lonOf(gx), lat = latOf(gy);
  const wl = lon + (fbm(lon / WF, lat / WF, 1) - 0.5) * 2 * WARP, wt = lat + (fbm(lon / WF, lat / WF, 2) - 0.5) * 2 * WARP;
  // Land or sea under a finer warp of its own: the raster's coast runs along half-degree cell edges, and the broad warp
  // alone leaves long straight shores (one on a place's edge reads as a wall of sea).
  const c = landAt(wl + (fbm(lon / 0.35, lat / 0.35, 3, 2) - 0.5) * 1.2, wt + (fbm(lon / 0.35, lat / 0.35, 4, 2) - 0.5) * 1.2);
  if (!c) continue;
  // Sea along a place's edge with no place beyond it (the map's end): land there would stop dead in a straight line, so a
  // ragged strip 2 to 14 squares deep is sea (bays a degree or so long).
  { const ex = gx % N, ey = gy % N; let d = Infinity;
    if (!zoneAt(gx - ex - 1, gy)) d = Math.min(d, ex); if (!zoneAt(gx - ex + N, gy)) d = Math.min(d, N - 1 - ex);
    if (!zoneAt(gx, gy - ey - 1)) d = Math.min(d, ey); if (!zoneAt(gx, gy - ey + N)) d = Math.min(d, N - 1 - ey);
    if (d < 2 + 10 * Math.min(1, Math.max(0, (fbm(lon / 0.9, lat / 0.9, 5) - 0.3) / 0.4)) + 2 * fbm(lon / 0.25, lat / 0.25, 6)) continue; }
  // The region: the smoothed shares with a noise of a few squares, so the jungle's edge comes in tongues and islands.
  const jn = field(wl, wt, 'jS') + (fbm(lon * 2.2, lat * 2.2, 51) - 0.5) * 0.55, dn = field(wl, wt, 'dS') + (fbm(lon * 2.2, lat * 2.2, 52) - 0.5) * 0.35;
  // Height (km) with a little noise, so the upland's edge wanders; how steeply the land rises (km a square, from the
  // cells' heights alone).
  const el = field(wl, wt, 'elev') + (fbm(lon * 3, lat * 3, 13) - 0.5) * (UP.noise ?? 0.1), h = 0.5 / spd;
  const grad = Math.hypot(field(wl + h, wt, 'elev') - field(wl - h, wt, 'elev'), field(wl, wt + h, 'elev') - field(wl, wt - h, 'elev'));
  let reg = z.over.region || (dn > 0.5 ? 'D' : jn > 0.5 ? 'J' : 'G');
  // Above the upland's height the land is highland (H): its own grass, pines and lakes with stony shores.
  if (!z.over.region && reg !== 'D' && RG.H && el > (UP.elev ?? 0.75)) reg = 'H';
  if (PLAN) {
    const pn = PLAN.noise ?? 0.25, pt = planAt(wl + (fbm(lon * 3, lat * 3, 71) - 0.5) * 2 * pn, wt + (fbm(lon * 3, lat * 3, 72) - 0.5) * 2 * pn);
    PLANT[I(gx, gy)] = pt;
    if (pt >= 0 && !z.over.region) reg = PLAN.types[PTYPES[pt]].region;
  }
  REG[I(gx, gy)] = reg; ELEV[I(gx, gy)] = el;
  // Lakes by the cells' lake share interpolated, with a fine noise: a lake of one cell is a rounded pond, not a block.
  if (field(wl, wt, 'lake') + (fbm(lon * 6, lat * 6, 61) - 0.5) * 0.4 > 0.42) { CLS[I(gx, gy)] = 'lake'; continue; }
  const rel = field(lon, lat, 'relief') + (fbm(lon * 3, lat * 3, 5) - 0.5) * 0.45;
  // The upland's rim (an escarpment): within a band of its height, rock where the land rises steeply, hillside where
  // it rises less; where it rises gently there is no rim, and that is the way up.
  const rim = Math.abs(el - (UP.elev ?? 0.75)) < Math.max(SCARP.band ?? 0.07, grad * (SCARP.wide ?? 1.8));
  const swampy = c.wetS && field(wl, wt, 'wetS') > 0.5 && fbm(lon * 4, lat * 4, 7) > (SWP.noise ?? 0.45);
  const arid = landField(wl, wt, 'arid') + (fbm(lon * 2, lat * 2, 14) - 0.5) * 0.25;
  let k;
  if (rel > (RELF.summit ?? 1.32)) k = 'summit'; else if (rel > (RELF.ledge ?? 1.2)) k = 'ledge'; else if (rel > (RELF.mountain ?? 1.06)) k = 'mountain';
  else if (rim && grad > (SCARP.rock ?? 0.07)) k = 'mountain';
  else if (swampy) k = 'swamp';
  else if ((rel > (RELF.hill ?? 0.86) && fbm(lon * 3, lat * 3, 8) > (RELF.hillNoise ?? 0.45)) || (rim && grad > (SCARP.hill ?? 0.035))) k = 'hill';
  else {
    // Trees: a noise over a few squares; canopy where it is high, open woods round it, open ground below. Temperate
    // forest only where the raster has forest (on the highland, its forest or its jungle); the grassland keeps a few
    // copses. Dry grass by how dry the land is (`terrain.arid`): all of it below the first figure, in patches that
    // shrink as the land wets, none above the second; no trees where it is drier than `trees`.
    const n = fbm(lon * 2.5, lat * 2.5, 9), tS = field(wl, wt, 'fS') + (reg === 'H' ? field(wl, wt, 'jS') : 0);
    const [a0, a1] = ARID.dry || [0.25, 0.65], dryness = Math.min(1, Math.max(0, (a1 - arid) / (a1 - a0)));
    const patch = Math.min(1, Math.max(0, (fbm(lon * 1.5, lat * 1.5, 12) - 0.28) / 0.44)), treesOk = arid > (ARID.trees ?? 0.6);
    if (reg === 'J') k = n > 0.54 ? 'forest' : n > 0.43 ? 'woods' : 'ground';
    else if (reg === 'D') k = 'ground';
    else if (patch < dryness) k = 'dry';
    else if (tS > 0.4 && treesOk) k = n > 0.56 ? 'forest' : n > 0.44 ? 'woods' : 'ground';
    else k = treesOk && fbm(lon * 3, lat * 3, 11) > 0.74 ? 'woods' : 'ground';
  }
  if (z.over.dry && ['ground', 'woods', 'forest'].includes(k)) k = 'dry';
  CLS[I(gx, gy)] = k;
}
// Mountains climb a ring a square: a ledge stands wholly on mountain, a summit wholly on ledge.
const rankOf = { mountain: 1, ledge: 2, summit: 3 };
for (let pass = 0; pass < 3; pass++) for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
  const k = CLS[I(gx, gy)], r = rankOf[k]; if (!r || r === 1) continue;
  let ok = true;
  for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if ((rankOf[CLS[I(gx + dx, gy + dy)]] || 0) < r - 1) { ok = false; break; }
  if (!ok) CLS[I(gx, gy)] = r === 3 ? 'ledge' : 'mountain';
}
// Regions smoothed: a square takes the region of six or more of its eight neighbours (no one-square specks of grass in
// the jungle).
for (let pass = 0; pass < 2; pass++) {
  const next = REG.slice();
  for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
    const n = {};
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) { const r = REG[I(gx + dx, gy + dy)]; n[r] = (n[r] || 0) + 1; }
    const [best, cnt] = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    const z = zoneAt(gx, gy); if (z && cnt >= 6 && best !== REG[I(gx, gy)] && !z.over.region) next[I(gx, gy)] = best;
  }
  for (let i = 0; i < REG.length; i++) REG[i] = next[i];
}
// Smooth the plan's types as the regions (six of eight neighbours); each square then takes its type's region.
if (PLAN) {
  for (let pass = 0; pass < 3; pass++) {
    const next = PLANT.slice();
    for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
      if (PLANT[I(gx, gy)] < 0) continue;
      const n = {};
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) { const t = PLANT[I(gx + dx, gy + dy)]; if (t >= 0) n[t] = (n[t] || 0) + 1; }
      const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
      if (best && best[1] >= 6 && +best[0] !== PLANT[I(gx, gy)]) next[I(gx, gy)] = +best[0];
    }
    PLANT.set(next);
  }
  for (let i = 0; i < GW * GH; i++) { const z = zoneAt(i % GW, Math.floor(i / GW)); if (PLANT[i] >= 0 && z && !z.over.region) REG[i] = PLAN.types[PTYPES[PLANT[i]]].region; }
}
// Mountains of a few squares are hills (a lone crag of grey rock in the grass reads as a mistake).
{
  const seen = new Uint8Array(GW * GH);
  for (let s = 0; s < GW * GH; s++) {
    if (!rankOf[CLS[s]] || seen[s]) continue;
    const comp = [s], q = [s]; seen[s] = 1;
    while (q.length) { const i = q.pop(), x = i % GW; for (const d of [1, -1, GW, -GW]) { const j = i + d; if (j < 0 || j >= GW * GH || seen[j] || !rankOf[CLS[j]] || Math.abs((j % GW) - x) > 1) continue; seen[j] = 1; comp.push(j); q.push(j); } }
    if (comp.length < 24) for (const i of comp) CLS[i] = 'hill';
  }
}
// A summit of fewer than four squares is crag (a lone square of snow reads as a block of ice).
{
  const seen = new Uint8Array(GW * GH);
  for (let s = 0; s < GW * GH; s++) {
    if (CLS[s] !== 'summit' || seen[s]) continue;
    const comp = [s], q = [s]; seen[s] = 1;
    while (q.length) { const i = q.pop(), x = i % GW; for (const d of [1, -1, GW, -GW]) { const j = i + d; if (j < 0 || j >= GW * GH || seen[j] || CLS[j] !== 'summit' || Math.abs((j % GW) - x) > 1) continue; seen[j] = 1; comp.push(j); q.push(j); } }
    if (comp.length < 4) for (const i of comp) CLS[i] = 'ledge';
  }
}
// Soft land (ground, dry grass, woods, hills, swamp) smoothed: a square takes the class most of its eight neighbours
// have when five or more share it, so patches have round edges and no one-square specks.
const SOFT = new Set(['ground', 'dry', 'woods', 'hill', 'swamp']);
for (let pass = 0; pass < 2; pass++) {
  const next = CLS.slice();
  for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
    const i = I(gx, gy); if (!SOFT.has(CLS[i])) continue;
    const n = {};
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) { const k = CLS[I(gx + dx, gy + dy)]; if (SOFT.has(k)) n[k] = (n[k] || 0) + 1; }
    const [best, cnt] = Object.entries(n).sort((a, b) => b[1] - a[1])[0] || [];
    if (best && cnt >= 5 && best !== CLS[i]) next[i] = best;
    else if ((n[CLS[i]] || 0) <= 1 && CLS[i] !== 'ground') next[i] = best || 'ground';
  }
  for (let i = 0; i < CLS.length; i++) CLS[i] = next[i];
}
// Rivers: each reach of Strahler order `terrain.streams.strahler` and up (the first order a stream a square wide), and
// each lake's outlet, from its cell's centre to the next downstream, wider as it grows.
const drawnFrom = new Set(), drawnInto = new Set(), heads = [];
for (const k of continent) {
  const c = cells.get(k); if ((c.strahler < (STREAM.strahler ?? 2) && !c.lake) || c.flow_to < 0) continue;
  const d = cells.get(c.flow_to); if (!d || (c.lake && d.lake)) continue;
  drawnFrom.add(k); drawnInto.add(c.flow_to);
  if (!c.lake) heads.push([k, (c.lon - lon0) * spd, (lat0 - c.lat) * spd]);
  const [x0, y0] = [(c.lon - lon0) * spd, (lat0 - c.lat) * spd], [x1, y1] = [(d.lon - lon0) * spd, (lat0 - d.lat) * spd];
  const so = Math.max(c.strahler, c.lake ? d.strahler : 0, 1), w = so >= 4 ? 1.6 : so >= 3 ? 1.1 : so >= 2 ? 0.55 : (STREAM.width ?? 0.35);
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3) + 1;
  // A gentle meander: the reach bows to one side by noise.
  const bow = (vnoise(x0 / 7, y0 / 7, 21) - 0.5) * 3, nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1;
  // On it a fine wander (a square or so either way over a few squares) and a width that swells and narrows, so a
  // short reach's banks don't run ruler-straight.
  for (let s = 0; s <= steps; s++) {
    const t = s / steps, bx = x0 + (x1 - x0) * t, by = y0 + (y1 - y0) * t;
    const b = Math.sin(Math.PI * t) * bow + (vnoise(bx / 3, by / 3, 23) - 0.5) * 2.2 * Math.min(1, 4 * t, 4 * (1 - t));
    const x = bx + nx / nl * b, y = by + ny / nl * b, ww = w * (0.8 + 0.4 * vnoise(bx / 2, by / 2, 25));
    for (let gy = Math.floor(y - ww - 1); gy <= Math.ceil(y + ww + 1); gy++) for (let gx = Math.floor(x - ww - 1); gx <= Math.ceil(x + ww + 1); gx++) {
      if (!zoneAt(gx, gy) || Math.hypot(gx + 0.5 - x, gy + 0.5 - y) > ww + 0.15) continue;
      const cl = CLS[I(gx, gy)]; if (cl === 'ocean' || cl === 'lake' || (cl === 'river' && so < 2)) continue;
      CLS[I(gx, gy)] = so < 2 ? 'stream' : 'river';   // a first-order stream: shallow water, waded
    }
  }
}
// A river's head (a reach no other reach runs into) out on open land rises from a spring pond, not from nowhere; one in
// hills or mountains needs none (it comes down off the high ground).
for (const [k, x, y] of heads) {
  if (drawnInto.has(k)) continue;
  let high = false;
  for (let dy = -3; dy <= 3 && !high; dy++) for (let dx = -3; dx <= 3; dx++) { const cl = CLS[I(Math.floor(x) + dx, Math.floor(y) + dy)]; if (['hill', 'mountain', 'ledge', 'summit', 'lake', 'ocean'].includes(cl)) { high = true; break; } }
  if (high) continue;
  const r = (STREAM.spring ?? 1.6) + vnoise(x / 3, y / 3, 47) * 0.8;
  for (let gy = Math.floor(y - r - 1); gy <= Math.ceil(y + r + 1); gy++) for (let gx = Math.floor(x - r - 1); gx <= Math.ceil(x + r + 1); gx++) {
    if (!zoneAt(gx, gy)) continue;
    const d = Math.hypot(gx + 0.5 - x, gy + 0.5 - y) + (vnoise(gx / 1.5, gy / 1.5, 49) - 0.5) * 0.9;
    if (d <= r && CLS[I(gx, gy)] !== 'ocean') CLS[I(gx, gy)] = 'lake';
  }
}
// Calderas: a ring of peaks round a crater (forest and a lake in it); the ring is the rim's own rock.
for (const s of sites) if (s.ring) {
  const [cx, cy] = s.g, { inner, rim, outer } = s.ring;
  for (let gy = cy - outer - 1; gy <= cy + outer + 1; gy++) for (let gx = cx - outer - 1; gx <= cx + outer + 1; gx++) {
    if (!zoneAt(gx, gy)) continue;
    const d = Math.hypot(gx - cx, gy - cy) + (vnoise(gx / 3, gy / 3, 31) - 0.5) * 1.2;
    let k = null;
    if (d < inner - 1.5) k = 'lake';
    else if (d < inner) k = 'woods';
    else if (d <= outer) { const h = 3 * (1 - Math.abs(d - rim) / (d < rim ? rim - inner : outer - rim)); k = h >= (s.ring.crest || 1.6) ? 'mountain' : 'ground'; if (k === 'mountain') RIM[I(gx, gy)] = 1; }
    if (k) CLS[I(gx, gy)] = k;
  }
}
// ---- Tiers: mountain country in steps (the layout's `tiers`; the user, 2026-12-19) --------------------------------------
// In the tier boxes the pass cuts the land's height (km) into `step`s on the 2x2 blocks the cliff sets need, adds a
// bump noise (`knoll` km over `knollScale` blocks) for lone rises and smooths the steps (`smooth` passes). A block above
// a lower neighbour (eight-way) becomes a riser: a cliff (a terrace edge, below), save where the land drops only to the
// north: there a walkable slope, since a face seen from the south would look up the hill. Walkable ramps (hillside)
// cross the risers at least `ramp.gap` blocks apart, each surviving at `ramp.keep`; a walkable top of under `peak`
// blocks that no ramp reaches turns to rock (a peak nobody climbs), and a bigger one gets its best ramp. The pass leaves
// water, rims and canyons' rock; sites and canyons come later and cut their ways through.
const TIERS_ = L.tiers || null, TEDGE = new Uint8Array(GW * GH);
if (TIERS_) {
  const BW = GW >> 1, BH = GH >> 1, B = (bx, by) => by * BW + bx, NB = -32768;
  const inBox = (gx, gy) => (TIERS_.boxes || []).some(([a, b, c, d]) => { const lo = lonOf(gx), la = latOf(gy); return lo >= a && lo <= b && la >= c && la <= d; });
  const WATER = new Set(['ocean', 'lake', 'river', 'stream']), SOFTT = new Set(['ground', 'dry', 'woods', 'forest', 'hill', 'swamp']);
  const LV = new Int16Array(BW * BH).fill(NB), WET_ = new Uint8Array(BW * BH), OPENB = new Uint8Array(BW * BH);
  const step = TIERS_.step ?? 0.28, base = TIERS_.base ?? 0.3, kn = TIERS_.knoll ?? 0, ks = TIERS_.knollScale ?? 4;
  for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) {
    const sq = [I(2 * bx, 2 * by), I(2 * bx + 1, 2 * by), I(2 * bx, 2 * by + 1), I(2 * bx + 1, 2 * by + 1)];
    if (!zoneAt(2 * bx, 2 * by) || !inBox(2 * bx, 2 * by) || sq.some((i) => CLS[i] === 'ocean')) continue;
    const e = sq.reduce((a, i) => a + ELEV[i], 0) / 4 + (fbm(bx / ks, by / ks, 811, 2) - 0.5) * 2 * kn;
    LV[B(bx, by)] = Math.floor((e - base) / step);
    if (sq.some((i) => WATER.has(CLS[i]))) WET_[B(bx, by)] = 1;
    if (sq.every((i) => SOFTT.has(CLS[i]) && !RIM[i])) OPENB[B(bx, by)] = 1;
  }
  const N4 = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  // Steps smoothed: a block takes the level five or more of its eight neighbours share (twice), so edges run in lines.
  for (let pass = 0; pass < (TIERS_.smooth ?? 2); pass++) {
    const next = LV.slice();
    for (let by = 1; by < BH - 1; by++) for (let bx = 1; bx < BW - 1; bx++) {
      const k = by * BW + bx; if (LV[k] === NB) continue;
      const n = {}; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) { const v = LV[(by + dy) * BW + bx + dx]; if (v !== NB) n[v] = (n[v] || 0) + 1; }
      const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; if (best && best[1] >= 5) next[k] = +best[0];
    }
    LV.set(next);
  }
  // Knolls (ART-PLAN W3): a plateau (four-way blocks of one level) of fewer than `minTop` blocks with no neighbour as
  // high goes down to its highest neighbour's level, until none is left: a one- or two-block rise is all riser, a
  // stump of cliff with no top to stand on.
  {
    const MINTOP = TIERS_.minTop ?? 0;
    let flat = 0;
    for (let round = 0; round < 4 && MINTOP; round++) {
      const seen = new Uint8Array(BW * BH); let changed = 0;
      for (let s = 0; s < BW * BH; s++) {
        if (seen[s] || LV[s] === NB) continue;
        const l = LV[s], q = [s], list = [s]; seen[s] = 1;
        while (q.length) { const k = q.pop(), x = k % BW, y = Math.floor(k / BW);
          for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= BW || ny >= BH) continue; const j = B(nx, ny); if (seen[j] || LV[j] !== l) continue; seen[j] = 1; q.push(j); list.push(j); } }
        if (list.length >= MINTOP) continue;
        let top = NB, higher = false;
        for (const k of list) { const x = k % BW, y = Math.floor(k / BW);
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= BW || ny >= BH) continue; const v = LV[B(nx, ny)]; if (v === NB || v === l) continue; if (v > l) higher = true; else top = Math.max(top, v); } }
        if (higher || top === NB) continue;
        for (const k of list) LV[k] = top;
        changed += list.length;
      }
      flat += changed;
      if (!changed) break;
    }
    if (MINTOP) console.log(`tiers: ${flat} knoll blocks flattened (tops under ${MINTOP} blocks)`);
  }
  const lvAt = (bx, by) => bx < 0 || by < 0 || bx >= BW || by >= BH ? NB : LV[B(bx, by)];
  // Risers: open blocks above a lower neighbour (no step at all below the base: the lowlands stay as they are).
  const RISER = new Uint8Array(BW * BH), PEAKB = new Uint8Array(BW * BH);
  for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) {
    const k = B(bx, by), l = LV[k]; if (l === NB || l < 0 || !OPENB[k]) continue;
    // Eight-way, so a riser along a diagonal contour is one wall, not blocks meeting at corners (which the cliff sets
    // can't draw).
    if ([...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dy]) => { const n = lvAt(bx + dx, by + dy); return n !== NB && n < l; })) RISER[k] = 1;
  }
  // Walkable blocks a riser joins, by side: [north/south] or [west/east] pairs one step apart.
  const walkB = (bx, by) => bx >= 0 && by >= 0 && bx < BW && by < BH && LV[B(bx, by)] !== NB && !RISER[B(bx, by)] && !WET_[B(bx, by)];
  const pairOf = (bx, by) => {
    for (const [ax, ay, cx, cy] of [[0, -1, 0, 1], [-1, 0, 1, 0]]) {
      if (!walkB(bx + ax, by + ay) || !walkB(bx + cx, by + cy)) continue;
      const a = LV[B(bx + ax, by + ay)], c = LV[B(bx + cx, by + cy)];
      if (Math.abs(a - c) === 1) return [[bx + ax, by + ay], [bx + cx, by + cy]];
    }
    return null;
  };
  const RAMP = new Uint8Array(BW * BH), ramps = [], gap = (TIERS_.ramp || {}).gap ?? 6, keep = (TIERS_.ramp || {}).keep ?? 0.85;
  const cand = [];
  for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) if (RISER[B(bx, by)] && pairOf(bx, by)) cand.push([bx, by]);
  cand.sort((a, b) => hash(a[0], a[1], 821) - hash(b[0], b[1], 821));
  const farFrom = (list, bx, by, g) => !list.some(([x, y]) => Math.max(Math.abs(x - bx), Math.abs(y - by)) < g);
  for (const [bx, by] of cand) {
    if (!farFrom(ramps, bx, by, gap)) continue;
    if (hash(bx, by, 823) > keep) { ramps.push([bx, by]); continue; }   // a stretch with no way up (its slot taken)
    ramps.push([bx, by]); RAMP[B(bx, by)] = 1;
  }
  // Walkable tops by component (four-way over blocks of one level, ramps joining levels): a top no ramp reaches and
  // smaller than `peak` blocks is rock; a bigger one gets its first candidate ramp.
  const comp = new Int32Array(BW * BH).fill(-1), comps = [];
  for (let s = 0; s < BW * BH; s++) {
    if (comp[s] >= 0 || !walkB(s % BW, Math.floor(s / BW))) continue;
    const l = LV[s], q = [s], list = [s]; comp[s] = comps.length;
    while (q.length) { const k = q.pop(), x = k % BW, y = Math.floor(k / BW);
      for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy; if (!walkB(nx, ny)) continue; const j = B(nx, ny); if (comp[j] >= 0 || LV[j] !== l) continue; comp[j] = comps.length; q.push(j); list.push(j); } }
    comps.push({ l, list, ramped: false });
  }
  for (let k = 0; k < BW * BH; k++) if (RAMP[k]) { const pr = pairOf(k % BW, Math.floor(k / BW)); if (pr) for (const [x, y] of pr) comps[comp[B(x, y)]].ramped = true; }
  // A component needs a ramp unless no riser of its level edges it (a valley floor, or ground running off the tiers
  // onto the lowlands).
  const lowest = (c) => !c.list.some((k) => { const x = k % BW, y = Math.floor(k / BW); return N4.some(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < BW && ny < BH && RISER[B(nx, ny)] && LV[B(nx, ny)] === c.l; }); });
  let peaks = 0, forced = 0;
  const PEAK = TIERS_.peak ?? 6;
  comps.forEach((c, ci) => {
    if (c.ramped || lowest(c)) return;
    if (c.list.length < PEAK && c.list.every((k) => OPENB[k])) { for (const k of c.list) { RISER[k] = 1; PEAKB[k] = 1; } peaks++; return; }
    const r = cand.find(([x, y]) => { const pr = pairOf(x, y); return pr && pr.some(([a, b]) => comp[B(a, b)] === ci); });
    if (r) { RAMP[B(r[0], r[1])] = 1; forced++; }
  });
  // North-only drops are slopes (below); a run of cliff risers shorter than `minRun` blocks once those are out is a
  // slope too (a lone stub of cliff reads as a stump, not an edge).
  const northOnly = (bx, by) => { const l = LV[B(bx, by)], low = ([dx, dy]) => { const n = lvAt(bx + dx, by + dy); return n !== NB && n < l; };
    return ![[0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0]].some(low) && [[0, -1], [1, -1], [-1, -1]].some(low); };
  {
    const cliffB = (bx, by) => bx >= 0 && by >= 0 && bx < BW && by < BH && RISER[B(bx, by)] && !RAMP[B(bx, by)] && !PEAKB[B(bx, by)] && !northOnly(bx, by);
    const seen = new Uint8Array(BW * BH), MIN = TIERS_.minRun ?? 3;
    for (let s = 0; s < BW * BH; s++) {
      const sx = s % BW, sy = Math.floor(s / BW); if (seen[s] || !cliffB(sx, sy)) continue;
      const q = [s], run = [s]; seen[s] = 1;
      while (q.length) { const k = q.pop(), x = k % BW, y = Math.floor(k / BW);
        for (const [dx, dy] of [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + dx, ny = y + dy; if (!cliffB(nx, ny) || seen[B(nx, ny)]) continue; seen[B(nx, ny)] = 1; q.push(B(nx, ny)); run.push(B(nx, ny)); } }
      if (run.length < MIN) for (const k of run) RAMP[k] = 1;
    }
  }
  let nr = 0, nc = 0, nramp = 0;
  for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) {
    const k = B(bx, by); if (!RISER[k]) continue;
    const sq = [I(2 * bx, 2 * by), I(2 * bx + 1, 2 * by), I(2 * bx, 2 * by + 1), I(2 * bx + 1, 2 * by + 1)];
    if (RAMP[k]) { for (const i of sq) CLS[i] = 'hill'; nramp++; continue; }
    const l = LV[k], low = ([dx, dy]) => { const n = lvAt(bx + dx, by + dy); return n !== NB && n < l; };
    const southLow = [[0, 1], [1, 1], [-1, 1]].some(low), crest = !southLow && ![[1, 0], [-1, 0]].some(low) && [[0, -1], [1, -1], [-1, -1]].some(low);
    // A drop only to the north is a slope, walkable: seen from the south its face would look up the hill.
    if (crest && !PEAKB[k]) { for (const i of sq) CLS[i] = 'hill'; nc++; continue; }
    for (const i of sq) { CLS[i] = 'mountain'; TEDGE[i] = !PEAKB[k] && !PEAKB[B(bx, by - 1)] ? 1 : 0; }
    nr++;
  }
  console.log(`tiers: ${nr} cliff blocks, ${nc} north slopes, ${nramp} ramps (${forced} forced), ${peaks} peaks`);
}

// Canopy in whole masses: on the 2x2 blocks the cliff tiles need, a block is canopy when most of it is; blocks with
// fewer than two canopy blocks beside them go, masses under eight blocks go, and so does canopy within a square of water,
// a hill or a mountain (trunks don't stand in a lake). What goes becomes open woods.
{
  const BW = GW / 2, BH = GH / 2, B = new Uint8Array(BW * BH);
  for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) {
    let n = 0; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) n += CLS[I(bx * 2 + dx, by * 2 + dy)] === 'forest';
    B[by * BW + bx] = n >= 2 ? 1 : 0;
  }
  const near = (bx, by) => { for (let y = by * 2 - 1; y <= by * 2 + 2; y++) for (let x = bx * 2 - 1; x <= bx * 2 + 2; x++) { if (x < 0 || y < 0 || x >= GW || y >= GH) continue; const k = CLS[I(x, y)]; if (['ocean', 'lake', 'river', 'stream', 'swamp', 'hill', 'mountain', 'ledge', 'summit'].includes(k) || !zoneAt(x, y)) return true; } return false; };
  for (let pass = 0; pass < 2; pass++) for (let by = 1; by < BH - 1; by++) for (let bx = 1; bx < BW - 1; bx++) {
    const i = by * BW + bx, n = B[i - 1] + B[i + 1] + B[i - BW] + B[i + BW];
    if (B[i] && (n < 2 || near(bx, by))) B[i] = 0; else if (!B[i] && n >= 3 && !near(bx, by)) B[i] = 1;
  }
  // Notches: a third of the blocks on a mass's edge go (by position), so its outline is ragged, not a run of straight
  // walls; a block left with fewer than two beside it goes too.
  { const edge = [];
    for (let by = 1; by < BH - 1; by++) for (let bx = 1; bx < BW - 1; bx++) { const i = by * BW + bx; if (B[i] && (!B[i - 1] || !B[i + 1] || !B[i - BW] || !B[i + BW]) && hash(bx, by, 71) < 0.33) edge.push(i); }
    for (const i of edge) B[i] = 0;
    for (let by = 1; by < BH - 1; by++) for (let bx = 1; bx < BW - 1; bx++) { const i = by * BW + bx; if (B[i] && B[i - 1] + B[i + 1] + B[i - BW] + B[i + BW] < 2) B[i] = 0; } }
  const seen = new Uint8Array(BW * BH);
  for (let s = 0; s < BW * BH; s++) {
    if (!B[s] || seen[s]) continue;
    const comp = [s], q = [s]; seen[s] = 1;
    while (q.length) { const i = q.pop(); for (const d of [1, -1, BW, -BW]) { const j = i + d; if (j >= 0 && j < B.length && B[j] && !seen[j] && Math.abs((j % BW) - (i % BW)) <= 1) { seen[j] = 1; comp.push(j); q.push(j); } } }
    if (comp.length < 8) for (const i of comp) B[i] = 0;
  }
  for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const i = I(bx * 2 + dx, by * 2 + dy);
    if (B[by * BW + bx]) { if (SOFT.has(CLS[i]) || CLS[i] === 'forest') CLS[i] = 'forest'; }
    else if (CLS[i] === 'forest') CLS[i] = 'woods';
  }
}
// Coasts: sand along the sea, a square or two deep. With `terrain.beach: {relief, arid}` (ART-IMPROVEMENT.md G2) only
// where the land's relief (km, the cells') is under `relief` or it is drier than `arid`: a low or dry coast is beach,
// a high one (the orogen's quartzite and schist) meets the sea with its own ground.
const BEACH = TER.beach || null;
for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
  const i = I(gx, gy); if (!zoneAt(gx, gy) || !SOFT.has(CLS[i]) && CLS[i] !== 'forest') continue;
  if (BEACH) { const lon = lonOf(gx), lat = latOf(gy); if (landField(lon, lat, 'relief') >= BEACH.relief && landField(lon, lat, 'arid') >= (BEACH.arid ?? 0)) continue; }
  const deep = fbm(gx / 4, gy / 4, 61) > 0.5 ? 2 : 1;
  let sea = false;
  for (let dy = -deep; dy <= deep && !sea; dy++) for (let dx = -deep; dx <= deep; dx++) { if (Math.abs(dx) + Math.abs(dy) > deep) continue; const x = gx + dx, y = gy + dy; if (zoneAt(x, y) && CLS[I(x, y)] === 'ocean') { sea = true; break; } }
  if (sea) CLS[i] = 'sand';
}

// ---- Canyons: passes and gorges carved into raised rock ------------------------------------------------------------------
// A site's `pass` (after Highpass Hold) or `gorge` (after the Gorge of King Xorbb) is a canyon: a floor along each of its
// `routes` (lines through the world's squares [gx, gy], smoothed; one whose last point is its first is a loop) and round
// its `rooms` (ragged widenings with marks in them, offsets from their centres) and `ponds`, walled by rock raised
// `walls` squares deep (by a noise) over the open land round it. Water stays (a river runs through the walls); a stream
// in the walls becomes rock, and a pocket of open land the walls shut in (under `pocket` squares) is filled. A pass's
// routes carry a road (a ford over a river), which narrows to the road alone at each of its `gates`; a gorge has no
// road. No road or way is cut through the walls later. Both set classes only (letters come after). The rock is then
// tiered by its distance from open ground, so the walls rise from slope to crag (`top`, the highest tier), and the rock
// between two ravines stands up as an island of crags.
const ROCKC = new Set(['mountain', 'ledge', 'summit']), TIER = ['mountain', 'ledge', 'summit'];
function rng(seed) { let st = seed >>> 0; return () => { st = (st + 0x6d2b79f5) >>> 0; let t = st; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const NEAR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], NEAR8 = [...NEAR4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const carvedBy = {};                           // site id -> {placed: [[gx, gy, ch, litter?]], mouths: [[gx, gy]]}
const SEAL = new Uint8Array(GW * GH);          // a canyon's walls: nothing later cuts through them
const FLOOR = new Uint8Array(GW * GH);         // a canyon's floor: another canyon's walls stop at it
// A disc of radius r (squares) round (cx, cy) (in squares, a square's centre at +0.5): its squares into `out`.
function disc(out, cx, cy, r) { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r + 0.05) out.add(I(x, y)); }
// A smooth line (Catmull-Rom) through squares' centres, a point every quarter square; closed if it ends where it began.
function smoothLine(pts) {
  const closed = pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
  const P = (closed ? pts.slice(0, -1) : pts).map(([x, y]) => [x + 0.5, y + 0.5]), n = P.length, out = [];
  const at = (k) => (closed ? P[(k + n) % n] : P[Math.max(0, Math.min(n - 1, k))]);
  for (let k = 0; k < (closed ? n : n - 1); k++) {
    const p0 = at(k - 1), p1 = at(k), p2 = at(k + 1), p3 = at(k + 2), steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 4);
    for (let t = 0; t < steps; t++) {
      const u = t / steps, u2 = u * u, u3 = u2 * u, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(closed ? out[0] : P[n - 1]);
  return out;
}
function carveCanyon(s, m, isPass) {
  const rnd = rng(m.seed || 5), ph = rnd() * 1000, WET = new Set(['river', 'lake', 'ocean']);
  const routes = (m.routes || []).map((r, k) => ({ ...r, k, line: smoothLine(r.path) }));
  if (!routes.length) throw new Error(`${s.id}: a canyon needs routes`);
  const gates = (m.gates || []).map((g) => {
    // The route's point nearest the gate's square, and the way the route runs there.
    let best = null;
    for (const r of routes) r.line.forEach(([x, y], j) => { const d = Math.hypot(x - g.at[0] - 0.5, y - g.at[1] - 0.5); if (!best || d < best.d) best = { d, r, j }; });
    if (best.d > 1.5) throw new Error(`${s.id}: gate ${g.ch} at ${g.at} is not on a route`);
    const L = best.r.line, a = L[Math.max(0, best.j - 4)], b = L[Math.min(L.length - 1, best.j + 4)];
    return { ...g, along: Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? [1, 0] : [0, 1] };
  });
  const nearGate = (x, y) => gates.some((g) => Math.hypot(x - g.at[0] - 0.5, y - g.at[1] - 0.5) < 1.6);
  // The floor: along the routes (half-width by a noise along each), round the rooms (ragged), the ponds.
  const floor = new Set(), road = [];
  for (const r of routes) {
    const [w0, w1] = r.width || m.width || [1, 1.6];
    r.line.forEach(([x, y], j) => disc(floor, x, y, nearGate(x, y) ? 0.45 : w0 + (w1 - w0) * vnoise(ph + j / 10, r.k * 7, 906)));
    if (!isPass || r.road === false) continue;
    // Its road: the line's squares, a diagonal step gone round by the square beside it.
    for (const [x, y] of r.line) {
      const sq = I(Math.floor(x), Math.floor(y)), last = road[road.length - 1];
      if (last === sq) continue;
      if (last != null && last % GW !== sq % GW && Math.floor(last / GW) !== Math.floor(sq / GW)) road.push(I(sq % GW, Math.floor(last / GW)));
      road.push(sq);
    }
  }
  for (const h of m.rooms || []) { const [hx, hy] = [h.at[0] + 0.5, h.at[1] + 0.5], R = h.radius || 3;
    for (let y = Math.floor(hy - R - 2); y <= hy + R + 2; y++) for (let x = Math.floor(hx - R - 2); x <= hx + R + 2; x++) if (Math.hypot(x + 0.5 - hx, y + 0.5 - hy) < R + (vnoise(x / 2, y / 2, 907) - 0.5) * 1.5) floor.add(I(x, y)); }
  const pond = new Set();
  for (const p of m.ponds || []) { disc(pond, p.at[0] + 0.5, p.at[1] + 0.5, p.radius || 1.5); disc(floor, p.at[0] + 0.5, p.at[1] + 0.5, (p.radius || 1.5) + 1.2); }
  for (const i of floor) if (!zoneAt(i % GW, Math.floor(i / GW))) floor.delete(i);
  // The walls: open land within `walls` squares (eight ways) of the floor, the depth wandering by a noise; none within
  // `mouthOpen` squares of a mouth (the ends of the floor that open onto the land round it).
  const mouths = (m.mouths || [routes[0].path[0], routes[0].path[routes[0].path.length - 1]]).map(([x, y]) => [x, y]);
  const byMouth = (x, y) => mouths.some(([mx, my]) => Math.hypot(x - mx, y - my) < (m.mouthOpen ?? 5));
  const [d0, d1] = m.walls || [3, 6], depth = new Map(), q = [];
  for (const i of floor) { depth.set(i, 0); q.push(i); }
  const wall = new Set();
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % GW, y = Math.floor(i / GW), d = depth.get(i);
    for (const [dx, dy] of NEAR8) {
      const nx = x + dx, ny = y + dy, j = I(nx, ny); if (depth.has(j) || !zoneAt(nx, ny) || byMouth(nx, ny)) continue;
      const lim = d0 + (d1 - d0) * Math.min(1, Math.max(0, (fbm(nx / 5, ny / 5, 908) - 0.28) / 0.44));
      if (d + 1 > lim) continue;
      depth.set(j, d + 1); q.push(j); if (!FLOOR[j] && !WET.has(CLS[j])) wall.add(j);
    }
  }
  const top = m.top || 'summit';
  for (const i of wall) { CLS[i] = top; RIM[i] = 0; SEAL[i] = 1; }
  for (const i of floor) { FLOOR[i] = 1; SEAL[i] = 0; if (!WET.has(CLS[i]) && CLS[i] !== 'stream') { CLS[i] = m.floor || 'ground'; RIM[i] = 0; } }
  for (const i of pond) CLS[i] = 'lake';
  // Pockets of open land the walls shut in (not reaching the box round the canyon's edge): filled.
  let bx0 = GW, by0 = GH, bx1 = 0, by1 = 0;
  for (const i of wall) { const x = i % GW, y = Math.floor(i / GW); bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
  bx0 -= 6; by0 -= 6; bx1 += 6; by1 += 6;
  const open = (i) => !ROCKC.has(CLS[i]) && !WET.has(CLS[i]), seen = new Set();
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
    const i0 = I(x, y); if (seen.has(i0) || !zoneAt(x, y) || !open(i0) || FLOOR[i0]) continue;
    const comp = [i0], cq = [i0]; seen.add(i0); let free = false;
    while (cq.length) { const i = cq.pop(), cx = i % GW, cy = Math.floor(i / GW);
      if (cx <= bx0 || cy <= by0 || cx >= bx1 || cy >= by1) free = true;
      for (const [dx, dy] of NEAR4) { const j = I(cx + dx, cy + dy); if (seen.has(j) || !zoneAt(cx + dx, cy + dy) || !open(j)) continue; if (FLOOR[j]) { free = true; continue; } seen.add(j); comp.push(j); cq.push(j); } }
    if (!free && comp.length < (m.pocket ?? 120)) for (const i of comp) { CLS[i] = top; SEAL[i] = 1; }
  }
  // The road (a ford where it crosses a river or a stream); at each gate the road alone for a square either side of it,
  // rock to its left and right.
  for (const i of road) CLS[i] = CLS[i] === 'stream' ? 'ford' : WET.has(CLS[i]) ? 'bridge' : 'road';
  const placed = [], bad = [], mark = (x, y, ch) => {
    const i = I(x, y), ex = x % N, ey = y % N;
    if (ROCKC.has(CLS[i]) || WET.has(CLS[i]) || ['road', 'ford', 'bridge'].includes(CLS[i]) || ex === 0 || ey === 0 || ex === N - 1 || ey === N - 1) bad.push(`${ch} at ${x},${y} (${CLS[i]}${ex === 0 || ey === 0 || ex === N - 1 || ey === N - 1 ? ', a place\'s edge' : ''})`);
    placed.push([x, y, ch]);
  };
  for (const g of gates) {
    const [gx, gy] = g.at, side = [g.along[1], g.along[0]];
    for (let t = -1; t <= 1; t++) { const x = gx + g.along[0] * t, y = gy + g.along[1] * t; CLS[I(x, y)] = 'road'; for (const sg of [-1, 1]) { const j = I(x + side[0] * sg, y + side[1] * sg); CLS[j] = 'mountain'; SEAL[j] = 1; FLOOR[j] = 0; } }
    placed.push([gx, gy, g.ch]);
  }
  for (const h of m.rooms || []) for (const [ch, off] of Object.entries(h.marks || {})) for (const [dx, dy] of Array.isArray(off[0]) ? off : [off]) mark(h.at[0] + dx, h.at[1] + dy, ch);
  for (const [ch, at] of Object.entries(m.marks || {})) for (const [x, y] of Array.isArray(at[0]) ? at : [at]) mark(x, y, ch);
  // Litter on the open floor (every square round it floor too).
  for (const i of floor) {
    const x = i % GW, y = Math.floor(i / GW); if (CLS[i] !== (m.floor || 'ground') || NEAR8.some(([dx, dy]) => !floor.has(I(x + dx, y + dy)))) continue;
    let acc = 0; const r = hash(x, y, 905); for (const [ch, p] of Object.entries(m.litter || {})) { acc += p; if (r < acc) { placed.push([x, y, ch, true]); break; } }
  }
  if (bad.length) throw new Error(`${s.id}: marks on the rock, the water, the road or a place's edge: ${bad.join('; ')}`);
  // Levels (a route's `levels`, one a path point; `ramps`: [x, y] squares kept open): each floor square takes the level
  // of the nearest point of a route that has them; a whole 2x2 block of floor beside lower floor becomes a terrace
  // edge (tiers' cliff), save blocks holding the road, a mark, a gate or a square within 1.5 of a ramp: the road climbs
  // each step as a slope, and a roadless route meets a lower one only at its ramps.
  if (routes.some((r) => r.levels)) {
    const pts = [];
    for (const r of routes) if (r.levels) r.line.forEach(([x, y]) => {
      let bk = 0, bd = Infinity; r.path.forEach(([px, py], k) => { const d = Math.hypot(px + 0.5 - x, py + 0.5 - y); if (d < bd) { bd = d; bk = k; } });
      pts.push([x, y, r.levels[bk]]);
    });
    const lvl = new Map();
    for (const i of floor) { const x = i % GW + 0.5, y = Math.floor(i / GW) + 0.5; let bl = 0, bd = Infinity; for (const [px, py, l] of pts) { const d = (px - x) ** 2 + (py - y) ** 2; if (d < bd) { bd = d; bl = l; } } lvl.set(i, bl); }
    const keep = new Set(road); for (const [x, y] of placed) keep.add(I(x, y));
    const rampNear = (x, y) => (m.ramps || []).some(([rx, ry]) => Math.hypot(x - rx, y - ry) < 1.6);
    let nr = 0;
    const blocks = new Set(); for (const i of floor) blocks.add(I((i % GW) & ~1, Math.floor(i / GW) & ~1));
    for (const b0 of blocks) {
      const bx = b0 % GW, by = Math.floor(b0 / GW), sq = [I(bx, by), I(bx + 1, by), I(bx, by + 1), I(bx + 1, by + 1)];
      // Floor (open, not the road, a mark or a gate) or the walls' rock; two floor squares at least.
      const fl = sq.filter((j) => floor.has(j) && CLS[j] === (m.floor || 'ground') && !keep.has(j));
      if (fl.length < 2 || !sq.every((j) => fl.includes(j) || (SEAL[j] && ROCKC.has(CLS[j]))) || sq.some((j) => rampNear(j % GW, Math.floor(j / GW)))) continue;
      const l = Math.max(...fl.map((j) => lvl.get(j)));
      const lower = sq.some((j) => { const x = j % GW, y = Math.floor(j / GW); return NEAR8.some(([dx, dy]) => { const k = I(x + dx, y + dy); return !sq.includes(k) && lvl.has(k) && lvl.get(k) < l; }); });
      if (!lower) continue;
      for (const j of sq) { CLS[j] = 'mountain'; FLOOR[j] = 0; SEAL[j] = 0; TEDGE[j] = 2; }
      nr++;
    }
    console.log(`${s.id}: ${nr} terrace-edge blocks across the floor`);
  }
  carvedBy[s.id] = { placed, mouths };
}
for (const s of sites) if (s.gorge) carveCanyon(s, s.gorge, false);
for (const s of sites) if (s.pass) carveCanyon(s, s.pass, true);
// The rock tiered by its distance from open ground (a square's eight neighbours): slope beside it, crag a square in,
// snow from three in (and no higher than it was: an old range keeps its own tiers).
{
  const d = new Int16Array(GW * GH).fill(-1), q = [];
  for (let i = 0; i < GW * GH; i++) if (!ROCKC.has(CLS[i])) { d[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % GW, y = Math.floor(i / GW); for (const [dx, dy] of NEAR8) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = I(nx, ny); if (d[j] < 0) { d[j] = d[i] + 1; q.push(j); } } }
  for (let i = 0; i < GW * GH; i++) if (ROCKC.has(CLS[i])) CLS[i] = TIER[Math.min(TIER.indexOf(CLS[i]), Math.min(3, d[i]) - 1)];
  // A summit of fewer than four squares is crag (as above).
  const seenS = new Uint8Array(GW * GH);
  for (let s0 = 0; s0 < GW * GH; s0++) {
    if (CLS[s0] !== 'summit' || seenS[s0]) continue;
    const comp = [s0], cq = [s0]; seenS[s0] = 1;
    while (cq.length) { const i = cq.pop(), x = i % GW; for (const dd of [1, -1, GW, -GW]) { const j = i + dd; if (j < 0 || j >= GW * GH || seenS[j] || CLS[j] !== 'summit' || Math.abs((j % GW) - x) > 1) continue; seenS[j] = 1; comp.push(j); cq.push(j); } }
    if (comp.length < 4) for (const i of comp) CLS[i] = 'ledge';
  }
}

// ---- Letters: each square's class in its region's letters -------------------------------------------------------------
// A mountain, a hill, a canopy or a swamp is one region's throughout (the region most of it lies in), so a range across
// the jungle's edge is one rock, not two.
const GROUPS = { mountain: 'm', ledge: 'm', summit: 'm', hill: 'h', forest: 'f', swamp: 's' };
// Outcrops of rock within three squares of each other are one range (so foothills between them don't split its rock).
const NEAR1 = [[1, 0], [-1, 0], [0, 1], [0, -1]], NEAR3 = [];
for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (dx || dy) NEAR3.push([dx, dy]);
{
  const seen = new Uint8Array(GW * GH);
  for (let s = 0; s < GW * GH; s++) {
    const gk = GROUPS[CLS[s]]; if (!gk || seen[s] || RIM[s]) continue;
    const comp = [s], q = [s]; seen[s] = 1; const votes = {};
    while (q.length) {
      const i = q.pop(); votes[REG[i]] = (votes[REG[i]] || 0) + 1;
      const x = i % GW;
      for (const d of gk === 'm' ? NEAR3 : NEAR1) { const j = i + d[0] + d[1] * GW; if (j < 0 || j >= GW * GH || seen[j] || GROUPS[CLS[j]] !== gk || RIM[j] || Math.abs((j % GW) - x) > 3) continue; seen[j] = 1; comp.push(j); q.push(j); }
    }
    const r = Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
    for (const i of comp) REG[i] = r;
  }
}
// A patch of desert of fewer than 40 squares (counting its open land, not sea or rock, whose region its range has
// voted) takes the region round it: a speck of sand amid the grass reads as stray beach. (The jungle's tongues and
// islands stay; they are what grades it into the grass.)
{
  const ROCK = new Set(['ocean', 'mountain', 'ledge', 'summit']);
  const seen = new Uint8Array(GW * GH);
  for (let s = 0; s < GW * GH; s++) {
    if (seen[s] || REG[s] !== 'D' || ROCK.has(CLS[s]) || !zoneAt(s % GW, Math.floor(s / GW)) || zoneAt(s % GW, Math.floor(s / GW)).over.region) continue;
    const comp = [s], q = [s], round = {}; seen[s] = 1;
    while (q.length) {
      const i = q.pop(), x = i % GW;
      for (const d of [1, -1, GW, -GW]) { const j = i + d; if (j < 0 || j >= GW * GH || Math.abs((j % GW) - x) > 1 || CLS[j] === 'ocean' || !zoneAt(j % GW, Math.floor(j / GW))) continue; if (REG[j] !== 'D') { round[REG[j]] = (round[REG[j]] || 0) + 1; continue; } if (!ROCK.has(CLS[j]) && !seen[j]) { seen[j] = 1; comp.push(j); q.push(j); } }
    }
    const best = Object.entries(round).sort((a, b) => b[1] - a[1])[0];
    if (comp.length < 40 && best) for (const i of comp) REG[i] = best[0];
  }
}
const chOf = (i, k) => RG[REG[i]].chars[k] || RG[REG[i]].chars.ground;
const regionCh = (i) => RG[REG[i]].chars.ground;
// Plain ground: the square's plan type's fill (ART-PLAN.md §3: never the region's grass back on the lava), else its region's.
const planOf = (i) => (PLAN && PLANT[i] >= 0 ? PLAN.types[PTYPES[PLANT[i]]] : null);
const groundCh = (i) => { const T = planOf(i); return T ? T.fill[1] : regionCh(i); };
function letter(i, gx, gy) {
  const k = CLS[i];
  if (RIM[i]) return RG[REG[i]].chars.rim;
  // A jungle swamp is marsh with pools of dark water in it, deep water in the pools' hearts (`chars.deep`).
  if (k === 'swamp' && RG[REG[i]].chars.pool) { const v = vnoise(gx / 2, gy / 2, 41); if (v > 0.6) return v > 0.7 && RG[REG[i]].chars.deep ? RG[REG[i]].chars.deep : RG[REG[i]].chars.pool; }
  // A region with `murky` rivers (the jungle's) runs them as its swamp water: dark water among the marsh, not the
  // lakes' blue (where one meets the other, the swamp water's blend sheet joins them).
  if (k === 'river' && RG[REG[i]].murky && RG[REG[i]].chars.pool) return RG[REG[i]].chars.pool;
  // A canyon's walls (sealed rock) keep the low granite slope (`crag`), the open mountains rise as tall cliffs.
  if (SEAL[i] && RG[REG[i]].chars.crag) { const c = { mountain: 'crag', ledge: 'cledge', summit: 'csummit' }[k]; if (c && RG[REG[i]].chars[c]) return RG[REG[i]].chars[c]; }
  return chOf(i, k);
}
for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) { if (zoneAt(gx, gy)) CH[I(gx, gy)] = letter(I(gx, gy), gx, gy); }
// A range a canyon is cut into is the canyon's rock throughout (the low slopes, tiered as they are): its walls and the
// open mountain would otherwise meet inside the rock, a cliff's face drawn where no ground is open.
{
  const CANYON = { mountain: 'crag', ledge: 'cledge', summit: 'csummit' };
  const canyonCh = (i) => { const R = RG[REG[i]].chars; return [R.crag, R.cledge, R.csummit].includes(CH[i]); };
  const q = []; for (let i = 0; i < GW * GH; i++) if (canyonCh(i)) q.push(i);
  let n = 0;
  while (q.length) {
    const i = q.pop(), x = i % GW;
    for (const d of [1, -1, GW, -GW, GW + 1, GW - 1, -GW + 1, -GW - 1]) {
      const j = i + d; if (j < 0 || j >= GW * GH || Math.abs((j % GW) - x) > 1 || !zoneAt(j % GW, Math.floor(j / GW))) continue;
      // By its letter, not its class: a fall's lip is open mountain too.
      const R = RG[REG[j]].chars, c = CANYON[CLS[j]] || { [R.mountain]: 'crag', [R.ledge]: 'cledge', [R.summit]: 'csummit' }[CH[j]];
      if (!c || !R[c] || RIM[j] || TEDGE[j] || ![R.mountain, R.ledge, R.summit].includes(CH[j])) continue;
      CH[j] = R[c]; q.push(j); n++;
    }
  }
  console.log(`${n} squares of open mountain joined to a canyon's rock`);
}

// Where the jungle meets the grassland, a band of mossy grass between them (`moss`, the region's letter for it): two
// squares deep on the jungle's side, one on the grass's, so the brown floor and the bright grass never touch.
{
  const SOFTG = new Set(['ground', 'dry', 'woods']);
  const mossy = (i, band) => { const x = i % GW, y = Math.floor(i / GW), r = REG[i];
    for (let dy = -band; dy <= band; dy++) for (let dx = -band; dx <= band; dx++) { const j = I(x + dx, y + dy); if (zoneAt(x + dx, y + dy) && REG[j] !== r && RG[REG[j]].chars.moss && RG[REG[j]].chars.ground !== RG[r].chars.ground && SOFTG.has(CLS[j])) return true; } return false; };
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const i = I(gx, gy), m = RG[REG[i]].chars.moss; if (!m || !zoneAt(gx, gy) || !SOFTG.has(CLS[i]) || RIM[i]) continue;
    if (mossy(i, RG[REG[i]].mossBand || 1)) CH[i] = m;
  }
  // Where the grassland meets the desert, its grass goes dry for two squares (a region's `dryBand`), so the green
  // fades through straw to the sand.
  const nearDesert = (i, band) => { const x = i % GW, y = Math.floor(i / GW);
    for (let dy = -band; dy <= band; dy++) for (let dx = -band; dx <= band; dx++) { const j = I(x + dx, y + dy); if (zoneAt(x + dx, y + dy) && REG[j] === 'D' && SOFTG.has(CLS[j])) return true; } return false; };
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const i = I(gx, gy), R = RG[REG[i]]; if (!R.dryBand || !zoneAt(gx, gy) || !['ground', 'woods'].includes(CLS[i]) || RIM[i] || CH[i] === R.chars.moss) continue;
    if (nearDesert(i, R.dryBand)) { CLS[i] = 'dry'; CH[i] = R.chars.dry; }
  }
}
// Banks: water is edged by its region's plain ground. In the grassland and highland, no dry grass, hillside or moss
// beside a stream, a river or a lake (a strip of green along water, and the grass's own bank sheets); in the jungle, a
// lake is ringed with sand, its swamp water (pools and murky rivers) with marsh, a stream with the floor.
{
  const near = (gx, gy, test) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const x = gx + dx, y = gy + dy; if (zoneAt(x, y) && test(I(x, y))) return true; } return false; };
  const soft = (i) => ['ground', 'dry', 'woods', 'hill', 'swamp'].includes(CLS[i]) && !RIM[i] && !SEAL[i] && !PLAIN[i];
  const pool = (i) => { const R = RG[REG[i]]; return !!R.chars.pool && CH[i] === R.chars.pool; };
  const blue = (i) => ['lake', 'river', 'stream'].includes(CLS[i]) && !pool(i);
  const nb = [];
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const i = I(gx, gy), R = RG[REG[i]]; if (!zoneAt(gx, gy) || !soft(i)) continue;
    if (REG[i] === 'J') {
      if (near(gx, gy, (j) => CLS[j] === 'stream')) { if (CH[i] !== R.chars.ground) nb.push([i, 'ground', R.chars.ground]); }
      else if (near(gx, gy, (j) => CLS[j] === 'lake')) nb.push([i, 'sand', chOf(i, 'sand')]);
      else if (near(gx, gy, pool)) nb.push([i, 'swamp', R.chars.swamp]);
    } else if (R.chars.ground === ',' && near(gx, gy, blue) && CH[i] !== ',') nb.push([i, 'ground', ',']);
  }
  for (const [i, k, ch] of nb) { CLS[i] = k; CH[i] = ch; }
}
// Walkable by letter (as tests/game.test.js and tools/diagonals.js read it).
const groundOf = (ch) => GROUND[ch];
const walkCh = (ch) => { if (ch == null || ch === '#' || ch === ' ') return false; const g = groundOf(ch); return !(g && (g.wall || g.walk === false)); };
const wetCh = (ch) => { const g = groundOf(ch); return !!(g && g.walk === false); };
const legendOf = {};                           // zone key -> { letter: def }
const isLegend = (gx, gy) => { const z = zoneAt(gx, gy); return !!(z && legendOf[z.key] && legendOf[z.key][CH[I(gx, gy)]]); };
// A legend square is walkable for the joins (a door, a monster, a prop one walks round), unless it is `sealed` (a city's
// buildings behind its wall: scenery nobody reaches).
const walk = (gx, gy) => { const z = zoneAt(gx, gy); if (!z) return false; const c = CH[I(gx, gy)]; if (legendOf[z.key] && legendOf[z.key][c]) return !legendOf[z.key][c].sealed; return walkCh(c); };

// Cliff sets (forest, snow pines, jungle, red rock, a fort) draw only shapes made of whole 2x2 blocks on the even grid: no one-row
// steps, no one-square spurs or strips. So a block is all one cliff letter or none: a block mostly cliff over plain
// ground is filled, the rest cleared. Every later cut clears whole blocks (layPath), and nothing later lays a cliff
// letter.
// The open mountains (`#` and its tiers) too: granite cliffs again (the user, 2026-12-16; flat rock under sprites
// 2026-12-15 to 12-16). Tiers count as the rock they stand on (CG); a canyon's sealed walls are left as they are (a
// canyon's floor is its own shape).
const TIEREDGE = new Set(Object.values((L.tiers || {}).edges || {}));
const cliffLetters = new Set(['}', ']', '⍋', '▧', '@', '▵', '#', ...Object.values((L.tiers || {}).edges || {})]);
const TIERS = { '(': '#', '?': '#', '▴': '▵' };
const CG = (ch) => TIERS[ch] || ch;
const isCliff = (i) => cliffLetters.has(CG(CH[i])) && !SEAL[i];
const blockOf = (i) => { const x = (i % GW) & ~1, y = Math.floor(i / GW) & ~1; return [I(x, y), I(x + 1, y), I(x, y + 1), I(x + 1, y + 1)]; };
// A cleared square takes the plain ground most of the open squares round it are on (rock of the grassland's region
// cleared in the jungle is jungle floor, not a patch of grass).
const clearSq = (i) => {
  const x = i % GW, cnt = {};
  for (const d of [1, -1, GW, -GW, GW + 1, GW - 1, -GW + 1, -GW - 1]) { const j = i + d; if (j < 0 || j >= GW * GH || Math.abs((j % GW) - x) > 1) continue; const g = groundCh(j); if (CH[j] === g) cnt[g] = (cnt[g] || 0) + 1; }
  const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  CH[i] = best ? best[0] : groundCh(i); CLS[i] = CLS[i] === 'forest' ? 'woods' : 'ground';
};
const sameZoneXY = (x0, y0, x1, y1) => Math.floor(x0 / N) === Math.floor(x1 / N) && Math.floor(y0 / N) === Math.floor(y1 / N);
for (let by = 0; by < GH; by += 2) for (let bx = 0; bx < GW; bx += 2) {
  if (!zoneAt(bx, by)) continue;
  const q = blockOf(I(bx, by)); if (q.some((i) => SEAL[i] || FLOOR[i])) continue;
  const c = q.map((i) => CG(CH[i])).find((ch) => cliffLetters.has(ch));
  if (!c) continue;
  const n = q.filter((i) => CG(CH[i]) === c).length, plain = q.every((i) => CG(CH[i]) === c || (walkCh(CH[i]) && !['stream', 'ford', 'bridge', 'road'].includes(CLS[i])));
  for (const i of q) if (n >= 2 && plain) { if (CG(CH[i]) !== c) { CH[i] = c; if (c === '#' || c === '▵' || TIEREDGE.has(c)) CLS[i] = 'mountain'; } } else if (isCliff(i)) clearSq(i);
}
// Clear (to plain ground) every cliff square not in a whole block of it, and one of two whole blocks that meet only at
// a corner. Stamped squares stay. Returns how many squares it cleared.
function alignCliffs() {
  let n = 0;
  for (let by = 0; by < GH; by += 2) for (let bx = 0; bx < GW; bx += 2) {
    if (!zoneAt(bx, by)) continue;
    const q = blockOf(I(bx, by)), c = CG(CH[q[0]]);
    if (q.some((i) => SEAL[i])) continue;
    // A whole block stays unless another cliff set (a stamped fort) touches it: each counts the other as its own.
    const touches = () => { for (let y = by - 1; y <= by + 2; y++) for (let x = bx - 1; x <= bx + 2; x++) { const k = CG(CH[I(x, y)]); if (zoneAt(x, y) && sameZoneXY(bx, by, x, y) && cliffLetters.has(k) && k !== c && !SEAL[I(x, y)]) return true; } return false; };
    if (cliffLetters.has(c) && q.every((i) => CG(CH[i]) === c) && !touches()) continue;
    for (const i of q) if (isCliff(i) && !FIX[i]) { clearSq(i); n++; }
  }
  const whole = (bx, by) => { const q = blockOf(I(bx, by)), c = CG(CH[q[0]]); return cliffLetters.has(c) && q.every((i) => CG(CH[i]) === c && !SEAL[i]) ? c : null; };
  for (let by = 0; by + 2 < GH; by += 2) for (let bx = 0; bx + 2 < GW; bx += 2) {
    if (bx % N === N - 2 || by % N === N - 2 || !zoneAt(bx, by)) continue;   // the four blocks in one place
    const a = whole(bx, by), b = whole(bx + 2, by), c = whole(bx, by + 2), d = whole(bx + 2, by + 2);
    const pairs = [];
    if (a && a === d && b !== a && c !== a) pairs.push([bx + 2, by + 2], [bx, by]);
    if (b && b === c && a !== b && d !== b) pairs.push([bx, by + 2], [bx + 2, by]);
    for (let k = 0; k < pairs.length; k += 2) {
      const pick = [pairs[k], pairs[k + 1]].find(([x, y]) => blockOf(I(x, y)).every((i) => !FIX[i]));
      if (pick) for (const i of blockOf(I(...pick))) { clearSq(i); n++; }
    }
  }
  return n;
}

// A caldera's rim (`▪`, a cliff set since 2026-12-26) closes a crater in, so it is filled out to whole blocks, not cut
// back: the plain open ground in a block it touches becomes rim. Doors, people, water, roads and stamps stay.
function fillRim() {
  for (let by = 0; by < GH; by += 2) for (let bx = 0; bx < GW; bx += 2) {
    if (!zoneAt(bx, by)) continue;
    const q = blockOf(I(bx, by)); if (!q.some((i) => CH[i] === '▪')) continue;
    for (const i of q) if (!FIX[i] && !SEAL[i] && !isLegend(i % GW, Math.floor(i / GW)) && walkCh(CH[i]) && !['stream', 'ford', 'bridge', 'road'].includes(CLS[i])) { CH[i] = '▪'; CLS[i] = 'rim'; }
  }
}
// A way cut through it takes the whole block, of the open ground most of the squares round the block are.
function cutRim(i) {
  const q = blockOf(i), x0 = q[0] % GW, y0 = Math.floor(q[0] / GW), cnt = {};
  for (let r = 1; r <= 4 && !Object.keys(cnt).length; r++) for (let y = y0 - r; y <= y0 + 1 + r; y++) for (let x = x0 - r; x <= x0 + 1 + r; x++) {
    if (x < 0 || y < 0 || x >= GW || y >= GH || !zoneAt(x, y) || isLegend(x, y)) continue;
    const j = I(x, y); if (!walkCh(CH[j]) || wetCh(CH[j]) || ['stream', 'ford', 'bridge', 'road', 'swamp', 'shoal'].includes(CLS[j])) continue;
    const k = CH[j] + CLS[j]; (cnt[k] = cnt[k] || { n: 0, ch: CH[j], cl: CLS[j] }).n++;
  }
  const best = Object.values(cnt).sort((u, v) => v.n - u.n)[0] || { ch: groundCh(i), cl: 'ground' };
  for (const j of q) if (CH[j] === '▪' && !FIX[j] && !SEAL[j]) { CH[j] = best.ch; CLS[j] = best.cl; }
}

// ---- Villages: a site's cluster of whole-picture houses round a green, a lane through it (OVERWORLD.md §3) -------------
// s.town: {kit, side (squares wide, even), record, own: [{picture, label, door: letter, by: letter}], pictures: {location: picture},
// by: {location: letter}, stand: letters}. The pictures
// are the plan towns' (assets/world/cities.yaml `pictures`), each with its footprint (w x 4 squares) and its door where
// it is drawn. Layout `kits`: {like: another kit's fields, inn, shop, healer, trainer, bounty: [pictures] for a location by
// its first service kind, house: [pictures], well, clutter: [props], doorSprites}. Rows of houses facing south, a square or
// more of open ground round every one, some set back a square; no two alike side by side; what a place is stands on the
// ground beside its door (the user's rulings, ART-PLAN.md §1). `own`: a building the site brings, its door and whoever stands
// by it letters of the site's legend. `by`: who stands by a location's door; `stand`: letters set about the green.
function pictures() {
  if (pictures.c) return pictures.c;
  const PICS = pictures.c = {};
  const dir = path.join(repo, 'assets/wip/cities');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('-buildings.json')).sort()) for (const [sprite, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).sprites)) {
    if (v.picture && !PICS[v.picture]) PICS[v.picture] = { sprite, w: v.w, double: v.door === 'double' };
  }
  return PICS;
}
function townRecord(id) {
  townRecord.c = townRecord.c || {};
  if (!townRecord.c.places) townRecord.c.places = G.Yaml.parse(fs.readFileSync(path.join(repo, 'data/places.yaml'), 'utf8'));
  const r = townRecord.c.places[id]; if (!r || r.kind !== 'town' || !r.locations) throw new Error(`town record "${id}" not in places.yaml`);
  return r;
}
// The npcs whose home is a town record (data/npcs.yaml, data/citizens.yaml): [id, npc].
function townsfolk(id) {
  if (!townRecord.c.npcs) townRecord.c.npcs = Object.assign({}, ...['npcs', 'citizens'].map((f) => G.Yaml.parse(fs.readFileSync(path.join(repo, `data/${f}.yaml`), 'utf8'))));
  return Object.entries(townRecord.c.npcs).filter(([, v]) => v && v.home && v.home.place === id);
}
// The sign standing at a building's door: by its location's first service kind, from the town's `doorSprites`, else
// the kit's, else the layout's; `default` for a location with none.
function doorSprite(K, t, loc) {
  const m = Object.assign({}, L.doorSprites, K && K.doorSprites, t.doorSprites), kind = ((loc.services || [])[0] || {}).kind;
  return m[kind] || m.default || null;
}
function makeTown(s) {
  const kit = (id) => { const k = (L.kits || {})[id]; if (!k) throw new Error(`site ${s.id}: no kit ${id}`); return k.like ? Object.assign({}, kit(k.like), k) : k; };
  const t = s.town, K = kit(t.kit), W = t.side, BH = 4, si = (L.sites || []).findIndex((x) => x.id === s.id);
  if (W % 2 || W < 10) throw new Error(`site ${s.id}: town side ${W} (even, 10 or more)`);
  let seq = 0; const rnd = () => hash(si, ++seq, 311), pick = (a) => a[Math.floor(rnd() * a.length)];
  // Letters of its own (a place's legend may hold several sites): CJK extension A, 64 a site.
  const lg = Object.assign({}, s.legend || {}), byKey = {}; let nl = 0;
  const letter = (d, key) => { if (key && byKey[key]) return byKey[key]; if (nl > 63) throw new Error(`site ${s.id}: more than 64 letters`); const c = String.fromCharCode(0x3400 + 64 * si + nl++); lg[c] = d; if (key) byKey[key] = c; return c; };
  // What stands here: a building for each location, the site's own, then houses to fill the rows.
  const rec = t.record ? townRecord(t.record) : null, used = {};
  const picOf = (list, near) => {
    const ok = [].concat(list).filter((p) => { if (!pictures()[p]) throw new Error(`kit ${t.kit}: no town draws "${p}"`); return !near.includes(p); }), few = Math.min(...ok.map((p) => used[p] || 0));
    return ok.length ? pick(ok.filter((p) => (used[p] || 0) === few)) : null;
  };
  const must = (rec ? rec.locations : []).map((loc) => { const kind = ((loc.services || [])[0] || {}).kind, p = picOf((t.pictures || {})[loc.id] || K[kind] || K.house, []); used[p] = (used[p] || 0) + 1; return { loc, pic: p, w: pictures()[p].w }; });
  for (const o of t.own || []) must.push({ own: o, pic: o.picture, w: pictures()[o.picture].w });
  // The lane, two squares wide, where the rows beside it hold most houses; off the middle where that is as good.
  const rows = t.rows || (W >= 22 ? 3 : 2), cap = (c) => Math.floor((c + 1) / 4);
  let lane = 0, best = -1;
  for (let x = 4; x <= W - 6; x++) { const v = cap(x - 1) + cap(W - x - 3) + 0.4 * hash(si, x, 312); if (v > best) { best = v; lane = x; } }
  const green = W >= 16 ? 4 : 3, sqRow = rows > 2 ? 1 : 0, front = [BH];   // the green lies below row `sqRow`
  for (let r = 1; r < rows; r++) front.push(front[r - 1] + 1 + (r - 1 === sqRow ? green : 2) + BH);
  const H = front[rows - 1] + 2;
  const segs = front.flatMap((f, r) => (r ? [[0, lane - 2], [lane + 3, W - 1]] : [[0, W - 1]]).map(([a, b]) => ({ r, f, a, b, list: [] }))).filter((q) => q.b - q.a >= 2);
  const width = (q) => q.list.reduce((n, b) => n + b.w + 1, 0), room = (q) => q.b - q.a + 1 - width(q);
  // Its places first: round the green (the row above it, then those below), the widest first where they fit.
  const near = [...segs].sort((p, q) => Math.abs(p.r - sqRow) - Math.abs(q.r - sqRow) || (q.b - q.a) - (p.b - p.a));
  for (const b of [...must].sort((p, q) => q.w - p.w)) {
    const q = near.filter((z) => room(z) >= b.w).sort((x, y) => x.list.length - y.list.length || near.indexOf(x) - near.indexOf(y))[0];
    if (!q) throw new Error(`site ${s.id}: no room for ${b.loc ? b.loc.id : b.own.label}; a wider side`);
    q.list.push(b);
  }
  for (const q of segs) {
    for (let r = room(q); r >= 3; r = room(q)) {
      const fits = K.house.filter((p) => pictures()[p].w <= r), had = q.list.map((b) => b.pic), p = picOf(fits, had) || picOf(fits, had.slice(-1));
      if (!p) break;
      used[p] = (used[p] || 0) + 1; q.list.push({ pic: p, w: pictures()[p].w });
    }
    // Shuffled, but never two alike side by side.
    for (let k = 0; k < 12; k++) { for (let i = q.list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [q.list[i], q.list[j]] = [q.list[j], q.list[i]]; } if (q.list.every((b, i) => !i || !b.pic || b.pic !== q.list[i - 1].pic)) break; }
  }
  const g = Array.from({ length: H }, () => Array(W).fill('·')), built = [], fronts = new Set();
  const street = (x, y) => { if (g[y] && g[y][x] === '·') g[y][x] = '+'; };
  for (const q of segs) {
    let slack = q.b - q.a + 1 - width(q) + 1, x = q.a;
    q.list.forEach((b, i) => {
      const skip = Math.min(slack, Math.floor(rnd() * (slack + 1))); x += skip; slack -= skip;
      // Set back a square now and then: the row's street still runs straight, a path to the door.
      const f = q.f - (rnd() < 0.4 ? 1 : 0), P = pictures()[b.pic], mid = x + Math.floor(b.w / 2), cols = P.double ? [mid - 1, mid] : [mid];
      const label = b.loc ? b.loc.name : b.own ? b.own.label : 'A house';
      const body = letter({ kind: 'prop', sprite: 'none', label, on: '·' }, 'body ' + label);
      for (let y = f - BH + 1; y <= f; y++) for (let k = 0; k < b.w; k++) g[y][x + k] = body;
      g[f][x] = letter({ kind: 'prop', sprite: P.sprite, label, on: '·' }, 'house ' + P.sprite + label);
      if (b.loc || b.own) {
        const d = b.own ? b.own.door : letter({ kind: 'enter', location: b.loc.id, town: t.record, label, on: '·' });
        for (const c of cols) g[f][c] = d;
        const sign = b.loc && doorSprite(K, t, b.loc), at = cols[cols.length - 1] + 1;
        if (sign && at < x + b.w) g[f][at] = letter({ kind: 'prop', sprite: sign, lift: -5, label, on: '·' });
        const by = b.own ? b.own.by : (t.by || {})[b.loc.id];
        if (by) { g[f + 1][cols[0] - 1] = by; fronts.add((cols[0] - 1) + ',' + (f + 1)); }
      }
      for (const c of cols) { fronts.add(c + ',' + (f + 1)); for (let y = f + 1; y <= q.f + 1; y++) street(c, y); }
      built.push({ x, f, w: b.w, r: q.r, cols }); x += b.w + 1;
    });
  }
  // The streets: along each row's doors to the lane; the lane from the top row out to the south; a trodden square on it.
  front.forEach((f, r) => { const c = built.filter((b) => b.r === r).flatMap((b) => b.cols).concat(lane, lane + 1); for (let x = Math.min(...c); x <= Math.max(...c); x++) street(x, f + 1); });
  for (let y = front[0] + 1; y < H; y++) { street(lane, y); street(lane + 1, y); }
  const gy = front[sqRow] + 2;
  for (let y = gy; y < gy + (W >= 16 ? 2 : 1); y++) for (let x = Math.max(0, lane - 2); x <= Math.min(W - 1, lane + 3); x++) street(x, y);
  // The well on the green, on the lane's wider side; then what people leave out: on the green's edges and at the ends of
  // the rows, never before a door or in a gap one square wide.
  const wide = lane + 1 < W / 2 ? 1 : -1, put = (x, y, sprite, label, solid) => { g[y][x] = letter(Object.assign({ kind: 'prop', sprite, label }, solid === false ? { solid } : {}, { on: '·' }), sprite); };
  const wx = wide > 0 ? lane + 5 : lane - 4; if (K.well && g[gy + 1] && g[gy + 1][wx] === '·') put(wx, gy + 1, K.well.sprite, K.well.label);
  const spots = [];
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== '·' || fronts.has(x + ',' + y) || fronts.has(x + ',' + (y - 1)) || (x >= lane - 1 && x <= lane + 2)) continue;
    const beside = built.some((b) => (y === b.f || y === b.f - 1) && (x === b.x - 1 || x === b.x + b.w)), tight = [-1, 1].every((d) => !['·', '+', undefined].includes(g[y][x + d]));
    const onGreen = y > gy && y < gy + green - 1;
    if ((beside && !tight) || onGreen) spots.push([x, y]);
  }
  const laid = [], kinds = [...(K.clutter || [])];
  for (let n = Math.round(built.length * 0.9); n > 0 && spots.length && kinds.length; n--) {
    const [x, y] = spots.splice(Math.floor(rnd() * spots.length), 1)[0];
    if (laid.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 3) || Math.abs(x - wx) + Math.abs(y - gy - 1) < 2) { n++; continue; }
    const c = kinds.splice(Math.floor(rnd() * kinds.length), 1)[0]; if (!kinds.length) kinds.push(...K.clutter);
    put(x, y, c.sprite, c.label, c.solid); laid.push([x, y]);
  }
  // Whoever the site itself sets about its green, two squares and more apart.
  const about = [], set = []; for (let y = gy; y < gy + green - 1; y++) for (let x = 0; x < W; x++) if (g[y][x] === '·' && !fronts.has(x + ',' + y)) about.push([x, y]);
  for (const c of t.stand || '') {
    const free = about.filter(([x, y]) => g[y][x] === '·' && !set.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 3));
    if (!free.length) throw new Error(`site ${s.id}: no room on the green for ${c}`);
    const q = pick(free); g[q[1]][q[0]] = c; set.push(q);
  }
  // Its people: up to three, on the streets, off the lane and clear of the doors.
  const stubAt = rec ? [lane, gy] : null, stand = [];
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) if (g[y][x] === '+' && !fronts.has(x + ',' + y) && (x < lane - 1 || x > lane + 2)) stand.push([x, y]);
  for (const [id, v] of rec ? townsfolk(t.record).slice(0, 3) : []) {
    if (!stand.length) break;
    const [x, y] = stand.splice(Math.floor(rnd() * stand.length), 1)[0];
    g[y][x] = letter({ kind: 'npc', npc: id, label: v.title ? `${v.name}, ${v.title.toLowerCase()}` : v.name, on: '+' });
    for (let i = stand.length - 1; i >= 0; i--) if (Math.abs(stand[i][0] - x) + Math.abs(stand[i][1] - y) < 3) stand.splice(i, 1);
  }
  // A ring of plain ground, the lane running out over it.
  const ring = (row, y) => ['·', ...row, '·'], blank = Array(W).fill('·'), last = blank.map((c, x) => (x === lane || x === lane + 1 ? '+' : c));
  const out = [blank, ...g, last].map(ring);
  return { stamp: out.map((r) => r.join('')), legend: lg, parity: s.parity, stubTown: t.record, stubAt: stubAt && [stubAt[0] + 1, stubAt[1] + 1] };
}

// A town's plan (tools/citygen.js, assets/world/towns/<town>.yaml): `town: {plan: <town id>}` lays its streets and
// buildings as the stamp, centred on the site, its legend merged into the places it lands in; the town stays a record
// in places.yaml with no map, and `townStubs` gives it an `at` (its main gate's square) in the outdoors file.
const townStubs = {};
function makePlan(s) {
  const f = path.join(repo, 'assets/world/towns', s.town.plan + '.yaml');
  const P = G.Yaml.parse(fs.readFileSync(f, 'utf8'));
  s.planGate = P.gate; s.planTown = P.town;
  const rec = townRecord(P.town), legend = Object.assign({}, P.legend, s.legend || {});
  for (const d of Object.values(legend)) {
    if (!d.signFor) continue;             // the prop beside a location's door (tools/citygen.js)
    const loc = rec.locations.find((l) => l.id === d.signFor); delete d.signFor;
    d.sprite = (loc && doorSprite(null, s.town, loc)) || 'none';
    d.lift = -5;                          // its foot out on the ground in front of the wall, not against the wall's (the user, 2026-12-26)
  }
  return { stamp: P.rows, legend, parity: undefined, street: P.street };
}

// ---- Mazes: a site's labyrinth of two-square passages between two-square walls (so cliff tiles fit) ----------------------
// m: {cols, rows, seed, loops, wall, floor, ring, doors: [{side, at}], rooms: [{cell, span, marks}], ends: [letter...],
// litter: {letter: share}}. Returns stamp rows with a ring (`ring`, else the land as it is) round the outside, '+' (road)
// before each door. Long winding
// passages and dead ends (a depth-first walk), a few loops; rooms are cells run together; `ends` go in the dead ends
// farthest from the doors, farthest first.
function makeMaze(m) {
  let st = (m.seed || 7) >>> 0;
  const rnd = () => { st = (st + 0x6d2b79f5) >>> 0; let t = st; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const C = m.cols, R = m.rows, P = 4, W = C * P + 2, H = R * P + 2;
  const g = Array.from({ length: H }, () => Array(W).fill('#'));
  const D = [[0, -1, 'N'], [1, 0, 'E'], [0, 1, 'S'], [-1, 0, 'W']];
  const open = Array.from({ length: R }, () => Array.from({ length: C }, () => new Set()));
  const link = (i, j, d) => { const [dx, dy, n] = D[d]; open[j][i].add(n); open[j + dy][i + dx].add(D[(d + 2) % 4][2]); };
  const roomOf = {};
  (m.rooms || []).forEach((rm, k) => { for (let j = 0; j < rm.span[1]; j++) for (let i = 0; i < rm.span[0]; i++) roomOf[(rm.cell[0] + i) + ',' + (rm.cell[1] + j)] = k; });
  const seen = new Set(), start = [Math.floor(C / 2), Math.floor(R / 2)], stack = [start];
  seen.add(start.join(','));
  while (stack.length) {
    const [i, j] = stack[stack.length - 1];
    const nx = shuffle([0, 1, 2, 3]).find((d) => { const ii = i + D[d][0], jj = j + D[d][1]; return ii >= 0 && jj >= 0 && ii < C && jj < R && !seen.has(ii + ',' + jj); });
    if (nx == null) { stack.pop(); continue; }
    link(i, j, nx);
    const ii = i + D[nx][0], jj = j + D[nx][1]; seen.add(ii + ',' + jj); stack.push([ii, jj]);
  }
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) for (const d of [1, 2]) {
    const ii = i + D[d][0], jj = j + D[d][1];
    if (ii >= C || jj >= R) continue;
    const a = roomOf[i + ',' + j], b = roomOf[ii + ',' + jj];
    if (a != null && a === b) link(i, j, d);
    else if (!open[j][i].has(D[d][2]) && rnd() < (m.loops || 0)) link(i, j, d);
  }
  const carve = (x, y) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) g[y][x] = '.'; };
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    const x = 2 + P * i, y = 2 + P * j;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) carve(x + a, y + b);
    if (open[j][i].has('E')) for (let a = 2; a < P; a++) for (let b = 0; b < 2; b++) carve(x + a, y + b);
    if (open[j][i].has('S')) for (let a = 0; a < 2; a++) for (let b = 2; b < P; b++) carve(x + a, y + b);
    // Inside a room the wall pillars between four of its cells go too.
    const rm = roomOf[i + ',' + j];
    if (rm != null && roomOf[(i + 1) + ',' + j] === rm && roomOf[i + ',' + (j + 1)] === rm && roomOf[(i + 1) + ',' + (j + 1)] === rm) for (let a = 2; a < P; a++) for (let b = 2; b < P; b++) carve(x + a, y + b);
  }
  // Doors: through the outer wall at a cell's row (W, E) or column (N, S).
  const doorSq = [];
  for (const dr of m.doors || []) {
    const k = 2 + P * dr.at;
    const sq = dr.side === 'W' ? [[0, k], [1, k], [0, k + 1], [1, k + 1]] : dr.side === 'E' ? [[W - 1, k], [W - 2, k], [W - 1, k + 1], [W - 2, k + 1]]
      : dr.side === 'N' ? [[k, 0], [k, 1], [k + 1, 0], [k + 1, 1]] : [[k, H - 1], [k, H - 2], [k + 1, H - 1], [k + 1, H - 2]];
    for (const [x, y] of sq) { g[y][x] = '.'; doorSq.push([x, y]); }
  }
  // Distances from the doors, to put things in the far dead ends.
  const dist = new Map(), q = [];
  for (const [x, y] of doorSq) { dist.set(x + ',' + y, 0); q.push([x, y]); }
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of D) { const k = (x + dx) + ',' + (y + dy); if (g[y + dy] && g[y + dy][x + dx] === '.' && !dist.has(k)) { dist.set(k, dist.get(x + ',' + y) + 1); q.push([x + dx, y + dy]); } } }
  const ends = [];
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) if (open[j][i].size === 1 && roomOf[i + ',' + j] == null) { const x = 2 + P * i, y = 2 + P * j; ends.push({ x, y, d: dist.get(x + ',' + y) || 0 }); }
  ends.sort((a, b) => b.d - a.d);
  (m.ends || []).forEach((ch, k) => { const e = ends[k]; if (e) g[e.y + (k % 2)][e.x + ((k >> 1) % 2)] = ch; });
  (m.rooms || []).forEach((rm) => { for (const [ch, [dx, dy]] of Object.entries(rm.marks || {})) g[2 + P * rm.cell[1] + dy][2 + P * rm.cell[0] + dx] = ch; });
  // Litter (bones, a skull): on floor squares with floor all round them, by position.
  let n = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (g[y][x] !== '.') continue;
    let acc = 0; const r = hash(x, y, 91 + (m.seed || 0));
    for (const [ch, p] of Object.entries(m.litter || {})) { acc += p; if (r < acc) { g[y][x] = ch; n++; break; } }
  }
  const unreached = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] !== '#' && !dist.has(x + ',' + y)) unreached.push([x, y]);
  if (unreached.filter(([x, y]) => g[y][x] === '.').length) console.warn(`maze: ${unreached.length} squares not reached from a door`);
  // The stamp: a ring of land round it, road before each door.
  const out = Array.from({ length: H + 2 }, () => Array(W + 2).fill(m.ring || ' '));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[y + 1][x + 1] = g[y][x] === '#' ? m.wall : g[y][x] === '.' ? m.floor : g[y][x];
  for (const [x, y] of doorSq) { const ox = x === 0 ? 0 : x === W - 1 ? W + 1 : x + 1, oy = y === 0 ? 0 : y === H - 1 ? H + 1 : y + 1; if (ox === 0 || oy === 0 || ox === W + 1 || oy === H + 1) out[oy][ox] = '+'; }
  return out.map((r) => r.join(''));
}

// ---- Sites: stamps, rings' marks ---------------------------------------------------------------------------------------
const recruits = [];
const YARD = new Uint8Array(GW * GH);           // a town's yards: a road goes round them, or in by the town's own street
const siteAnchor = {};                         // site id -> [gx, gy] squares the roads may start from
const OWNER = [];                              // square -> the site whose stamp lies on it
// The land gives way to a site (the bible places it; CLAUDE.md). Under its stamp's laid squares and a ring `fit`
// squares wide round them (default 1): lake, sea and rock become plain ground, a cliff block broken by it cleared;
// rivers and streams stay (roads bridge them); a stamp's own ground letters (water, wall) are left to it. A site left an
// island (no land from it reaching `reach` squares beyond its stamp) gets a causeway of ground three wide to the nearest
// shore. Returns the squares changed.
const ROCK = new Set(['mountain', 'ledge', 'summit', 'rim', 'crag', 'cledge', 'csummit']);
const SEA = new Set(['lake', 'ocean']);
function fitLand(s, x0, y0, w, h, st) {
  const m = s.fit ?? (s.town ? (s.town.margin ?? 3) : 1), reach = 6;
  let n = 0;
  const toLand = (i) => {
    if (FIX[i] || SEAL[i]) return;
    if (isCliff(i)) for (const j of blockOf(i)) if (!FIX[j] && isCliff(j)) clearSq(j);
    if (SEA.has(CLS[i]) || ROCK.has(CLS[i]) || RIM[i] || !walkCh(CH[i])) { CLS[i] = 'ground'; RIM[i] = 0; CH[i] = groundCh(i); n++; }
  };
  // A town's margin is plain ground whatever it was (swamp, forest, hill, dry): rivers, streams and roads stay.
  const plain = (i) => {
    toLand(i);
    if (!FIX[i] && !SEAL[i] && !['ground', 'river', 'stream', 'road', 'bridge', 'ford'].includes(CLS[i])) { CLS[i] = 'ground'; CH[i] = groundCh(i); n++; }
    PLAIN[i] = 1;
  };
  const inside = (x, y) => x >= x0 && y >= y0 && x < x0 + w && y < y0 + h;
  // The ring is round and ragged, not a box: a square outside the stamp is in it within a noisy distance of the stamp
  // (m - 2.5 to m + 2.5 squares, round at the corners; at least 1.5, so a gate's step stays land). Land made from
  // the sea there is beached with sand. The noise is fine and never clamped (a clamped one held flat for squares on
  // end, so the shore ran ruler-straight beside the stamp's side).
  const dist = (x, y) => Math.hypot(Math.max(x0 - x, 0, x - (x0 + w - 1)), Math.max(y0 - y, 0, y - (y0 + h - 1)));
  const reachAt = (x, y) => m <= 1 ? 1.5 : Math.max(1.5, m - 2 + 4 * vnoise(x / 2.5, y / 2.5, 83) + (hash(x, y, 84) - 0.5));
  const fromSea = [];
  for (let y = y0 - m - 1; y < y0 + h + m + 1; y++) for (let x = x0 - m - 1; x < x0 + w + m + 1; x++) {
    if (!zoneAt(x, y)) continue;
    if (inside(x, y)) { const c = st[y - y0][x - x0]; if (c === ' ' || (c !== '·' && c !== '+' && groundOf(c))) continue; }
    else if (dist(x, y) > reachAt(x, y)) continue;
    const i = I(x, y), wasSea = CLS[i] === 'ocean';
    if (s.town) plain(i); else toLand(i);
    if (wasSea && !inside(x, y) && CLS[i] !== 'ocean') fromSea.push([x, y]);
  }
  for (const [x, y] of fromSea) { const i = I(x, y);
    if (NEAR8.some(([dx, dy]) => zoneAt(x + dx, y + dy) && CLS[I(x + dx, y + dy)] === 'ocean')) { CLS[i] = 'sand'; CH[i] = chOf(i, 'sand'); } }
  // An island? Walk the land (anything not lake or sea) out from the stamp.
  const far = (x, y) => x < x0 - m - reach || y < y0 - m - reach || x >= x0 + w + m + reach || y >= y0 + h + m + reach;
  const seen = new Set(), q = [];
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (zoneAt(x, y) && !SEA.has(CLS[I(x, y)])) { seen.add(I(x, y)); q.push([x, y]); }
  let ok = false;
  for (let k = 0; k < q.length && !ok; k++) {
    const [x, y] = q[k];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, j = I(nx, ny);
      if (!zoneAt(nx, ny) || seen.has(j) || SEA.has(CLS[j])) continue;
      if (far(nx, ny)) { ok = true; break; }
      seen.add(j); q.push([nx, ny]);
    }
  }
  if (ok) return n;
  // The causeway: the shortest way over the water from the stamp to land beyond the ring.
  const prev = new Map(), bq = [];
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { prev.set(I(x, y), -1); bq.push([x, y]); }
  let end = null;
  for (let k = 0; k < bq.length && end == null; k++) {
    const [x, y] = bq[k];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, j = I(nx, ny);
      if (!zoneAt(nx, ny) || prev.has(j)) continue;
      prev.set(j, I(x, y));
      if (!SEA.has(CLS[j]) && !seen.has(j)) { end = j; break; }
      bq.push([nx, ny]);
    }
  }
  if (end == null) { console.warn(`site ${s.id}: an island, and no shore to join it to`); return n; }
  for (let i = end; i >= 0; i = prev.get(i)) { const x = i % GW, y = Math.floor(i / GW); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (zoneAt(x + dx, y + dy) && !inside(x + dx, y + dy)) toLand(I(x + dx, y + dy)); }
  console.log(`site ${s.id}: a causeway to the shore`);
  return n;
}
// A site's legend entry with a `picture` (one of the plan towns', as in `kits`): its letter in the stamp is the picture's
// bottom left square; the rest of its footprint (its width x 4 squares, plain ground in the stamp) is filled in here.
function layPictures(s, stamp) {
  const pics = Object.entries(s.legend || {}).filter(([, d]) => d.picture); if (!pics.length) return stamp;
  const g = stamp.map((r) => [...r]), used = new Set(Object.keys(s.legend)), si = (L.sites || []).findIndex((x) => x.id === s.id);
  let k = 0;
  for (const [c, d] of pics) {
    const list = [].concat(d.picture).map((p) => { if (!pictures()[p]) throw new Error(`site ${s.id}: no town draws "${p}"`); return pictures()[p]; });
    const body = String.fromCharCode(0x3400 + 64 * si + 63 - k++); s.legend[body] = { kind: 'prop', sprite: 'none', label: d.label, on: d.on };
    const letters = list.map((P, n) => { if (!n) return c; const e = String.fromCharCode(0x3400 + 64 * si + 63 - k++); s.legend[e] = Object.assign({}, d, { sprite: P.sprite }); delete s.legend[e].picture; return e; });
    let n = 0;
    stamp.forEach((row, y) => [...row].forEach((q, x) => {
      if (q !== c) return;
      const i = n++ % list.length, P = list[i];
      for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < P.w; dx++) { if (!dx && !dy) continue; const was = (g[y - dy] || [])[x + dx]; if (was !== (d.on || '·')) throw new Error(`site ${s.id}: "${was}" stands in the ${d.label} at ${x + dx},${y - dy}`); g[y - dy][x + dx] = body; }
      g[y][x] = letters[i];
    }));
    d.sprite = list[0].sprite; delete d.picture;
  }
  return g.map((r) => r.join(''));
}
function stampSite(s) {
  const z = zoneAt(...s.g); if (!z) throw new Error(`site ${s.id} is off the map`);
  // A site's legend and encounters go into its place; a canyon's, into each place a mark of it lands in (only the
  // letters that land there).
  const legendIn = (zz, k) => { const lgz = (legendOf[zz.key] = legendOf[zz.key] || {}), d = (s.legend || {})[k]; if (!d) return lgz;
    // (The same entry may stand on another ground where an earlier mark of it set `·` to its own.)
    const same = (a, b) => JSON.stringify({ ...a, on: 0 }) === JSON.stringify({ ...b, on: 0 }) && (a.on === b.on || ['·', '+'].includes(a.on) || ['·', '+'].includes(b.on));
    if (lgz[k] && !same(lgz[k], d)) throw new Error(`site ${s.id}: legend "${k}" is taken in ${zz.id}`);
    if (!lgz[k]) lgz[k] = { ...d }; zz.encounters = Object.assign(zz.encounters || {}, s.encounters || {}); return lgz; };
  const stamp = s.maze ? makeMaze(s.maze) : s.stamp && layPictures(s, s.stamp);
  // A stamp's letters go into the place each lands in (a stamp may run across a place's edge); a ring's or marks' into
  // the site's own place.
  if (!carvedBy[s.id] && !stamp) for (const k of Object.keys(s.legend || {})) legendIn(z, k);
  z.encounters = Object.assign(z.encounters || {}, s.encounters || {});
  if (s.wandering) z.wandering = (z.wandering || []).concat(s.wandering);
  const anchors = [];
  if (stamp) {
    // `·` the ground of the square's region, `+` its road, a space the terrain as it is; any other letter as written.
    const st = stamp.map((row) => [...row]), h = st.length, w = st[0].length;
    st.forEach((r, i) => { if (r.length !== w) throw new Error(`site ${s.id}: stamp row ${i} is ${r.length} wide, not ${w}`); });
    // Centred on the site where the bible puts it (CLAUDE.md: the land gives way, not the site), across a place's edge
    // if it falls there; a stamp with cliff letters laid so its blocks fall on the even grid (`parity`: the column and
    // row of its first block, 0 or 1).
    let x0 = s.g[0] - Math.floor(w / 2), y0 = s.g[1] - Math.floor(h / 2);
    const par = s.maze ? 1 : s.parity;
    if (par != null) { if ((x0 - par) % 2) x0 -= 1; if ((y0 - par) % 2) y0 -= 1; }
    s.origin = [x0, y0]; s.size = [w, h];
    if (s.stub) { s.stubAt = s.stub; s.stubTown = s.record; }
    if (s.stubAt || s.planGate) { const [px, py] = s.stubAt || s.planGate, gx = x0 + px, gy = y0 + py, gz = zoneAt(gx, gy); townStubs[s.stubTown || s.planTown] = { place: gz.id, x: gx - gz.c * N, y: gy - gz.r * N }; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const j = I(x0 + x, y0 + y);
      if (st[y][x] !== ' ' && !zoneAt(x0 + x, y0 + y)) throw new Error(`site ${s.id}: stamp off the map at ${x0 + x},${y0 + y}`);
      if (st[y][x] !== ' ' && OWNER[j] && OWNER[j] !== s.id) { console.warn(`site ${s.id}: stamp over ${OWNER[j]}'s at ${x0 + x},${y0 + y}`); y = h; break; }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (st[y][x] !== ' ') OWNER[I(x0 + x, y0 + y)] = s.id;
    fitLand(s, x0, y0, w, h, st);
    // `·` is one ground over the whole site: `yard` (the site's or its town's), else the fill most of its squares have.
    const most = {}; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (st[y][x] !== ' ') { const g = groundCh(I(x0 + x, y0 + y)); most[g] = (most[g] || 0) + 1; }
    const yard = s.yard || (s.town && s.town.yard) || (Object.entries(most).sort((a, b) => b[1] - a[1])[0] || [])[0];
    // A village's lanes are one ground: the road's outside its lane's end, unless its yard is that ground too (sand).
    if (s.town && !s.street) {
      const ex = x0 + Math.max(0, st[h - 1].indexOf('+')), ch = chOf(I(ex, Math.min(GH - 1, y0 + h)), 'road'), tile = (c) => (GROUND[c] || {}).tile || c;
      s.street = tile(ch) === tile(yard) ? '.' : ch;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = x0 + x, gy = y0 + y, i = I(gx, gy), zz = zoneAt(gx, gy);
      let c = st[y][x]; if (c === ' ') continue;
      const lgz = legendIn(zz, c);
      if (lgz[c] && lgz[c].on === '·') lgz[c] = Object.assign({}, lgz[c], { on: yard });
      if (lgz[c] && lgz[c].on === '+') { lgz[c] = Object.assign({}, lgz[c], { on: s.street || chOf(i, 'road') }); CLS[i] = 'road'; }
      if (c === '+') { c = s.street || chOf(i, 'road'); anchors.push([gx, gy]); CLS[i] = 'road'; }   // `street`: the town's paving
      else if (c === '·') c = yard;
      // Past a town's walls (and round a village) its lawns and yards run out raggedly into the land's own ground, not to a ruled line.
      if (s.town && (s.town.plan ? !lgz[c] && c !== s.street && walkCh(c) && c !== '=' : st[y][x] === '·')) {
        const d = Math.min(x, w - 1 - x, y, h - 1 - y);
        if (d < 4 && d < 4.5 * vnoise(gx / 2.6, gy / 2.6, 87) - 0.6) c = groundCh(i);
      }
      if (/[1-8]/.test(c)) { recruits.push({ n: +c, place: zz.id, at: [gx - zz.c * N, gy - zz.r * N] }); c = yard; }
      if (s.town && st[y][x] === '·') YARD[i] = 1;
      CH[i] = c; FIX[i] = 1;
      if (['lake', 'ocean', 'river', 'stream', 'swamp'].includes(CLS[i]) && !lgz[c] && c !== '=' && walkCh(c) && !wetCh(c)) CLS[i] = 'ground';   // dry ground laid over water is land (a ferry landed at one)
    }
  }
  for (const m of s.marks || []) { const gx = s.g[0] + m.at[0], gy = s.g[1] + m.at[1]; CH[I(gx, gy)] = m.char; FIX[I(gx, gy)] = 1; anchors.push([gx, gy]);
    // clear the ground round a mark so its door stands free
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = I(gx + dx, gy + dy); if (!FIX[j] && !walkCh(CH[j]) && !['lake', 'ocean'].includes(CLS[j])) { RIM[j] = 0; CLS[j] = 'ground'; CH[j] = groundCh(j); } }
  }
  // What a gorge or a pass put down (litter only on the plain ground, so the ground under it is the one it names), and
  // its mouths for the roads.
  const cv = carvedBy[s.id];
  if (cv) {
    for (const [gx, gy, c, litter] of cv.placed) {
      const i = I(gx, gy);
      if (litter && CH[i] !== regionCh(i)) continue;          // (a canyon's floor is its region's, whatever the plan)
      const lgz = legendIn(zoneAt(gx, gy), c);
      if (lgz[c] && lgz[c].on === '·') lgz[c] = Object.assign({}, lgz[c], { on: regionCh(i) });
      CH[i] = c; FIX[i] = 1;
    }
    anchors.push(...cv.mouths);
  }
  // A walled or planned town's roads start at its gate: the road squares on the stamp's edge, else all of them.
  if (stamp && s.town && anchors.length) {
    const [x0, y0] = s.origin, h = stamp.length, w = stamp[0].length;
    // (the square just outside each, in the margin: a road starts there, so it leaves the gate along the road)
    const out = ([x, y]) => [x === x0 ? x - 1 : x === x0 + w - 1 ? x + 1 : x, y === y0 ? y - 1 : y === y0 + h - 1 ? y + 1 : y];
    const edge = anchors.filter(([x, y]) => x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1).map(out).filter(([x, y]) => zoneAt(x, y));
    if (edge.length) anchors.splice(0, anchors.length, ...edge);
  }
  if (!anchors.length) anchors.push(s.g);
  siteAnchor[s.id] = anchors;
}
// ---- Keep slots and overlays (OVERWORLD.md §9) ----------------------------------------------------------------------
// `keep: [id]`: a place copied from the current outdoors file (the output path, or `--keep-from`, read before it is rewritten); its
// squares are FIX, so roads, joins and terrain passes leave it, and the neighbours' squares across its exits are made
// walkable and given the matching exit letters. `overlays`: hand edits laid over a place before diagonals and joins.
const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };
const DIRN = { N: 'North', S: 'South', E: 'East', W: 'West' };
// A slot's naming beside its `name` (the layout's slots comment): copied to the place as is.
const NAMING = ['native', 'short', 'means', 'people'];
const DIR4 = { W: [-1, 0], E: [1, 0], N: [0, -1], S: [0, 1] };
const setCls = (i) => { const c = CH[i]; if (CLS[i] === 'road' && walkCh(c)) return; CLS[i] = walkCh(c) ? 'ground' : wetCh(c) ? 'lake' : 'mountain'; RIM[i] = 0; SEAL[i] = 0; };
function keepPlaces() {
  const want = L.keep || [];
  if (!want.length) return;
  const oldPath = path.resolve(opt('--keep-from') || outPath), old = fs.existsSync(oldPath) ? G.Yaml.parse(fs.readFileSync(oldPath, 'utf8')) : {};
  for (const id of want) {
    const z = Object.values(zones).find((q) => q.id === id), p = old[id];
    if (!z) { console.warn(`keep ${id}: not a place of this layout; dropped`); continue; }
    if (!p || !Array.isArray(p.map)) { console.warn(`keep ${id}: not in ${path.relative(repo, oldPath)}; dropped`); continue; }
    if (p.map.length !== N || p.map.some((r) => [...r].length !== N)) { console.warn(`keep ${id}: grid is ${p.map.length} rows, not ${N}; dropped`); continue; }
    z.kept = p; for (const f of ['name', ...NAMING, 'blurb']) if (p[f] != null) z.over[f] = p[f];
    legendOf[z.key] = JSON.parse(JSON.stringify(p.legend || {}));
    z.encounters = JSON.parse(JSON.stringify(p.encounters || {}));
    z.wandering = p.wandering ? JSON.parse(JSON.stringify(p.wandering)) : undefined;
    p.map.forEach((row, y) => [...row].forEach((c, x) => { const i = I(z.c * N + x, z.r * N + y); CH[i] = c; FIX[i] = 1; setCls(i); }));
  }
  // Exits: the square across each kept exit becomes the facing letter (walkable, fixed).
  for (const z of Object.values(zones)) {
    if (!z.kept) continue;
    z.keptExits = [];
    const lg = legendOf[z.key];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (x && y && x < N - 1 && y < N - 1) continue;
      const gx = z.c * N + x, gy = z.r * N + y, ch = CH[I(gx, gy)], d = lg[ch];
      if (!d || d.kind !== 'stairs' || !d.edge) continue;
      const dd = x === 0 ? 'W' : x === N - 1 ? 'E' : y === 0 ? 'N' : 'S', [dx, dy] = DIR4[dd], o = zoneAt(gx + dx, gy + dy), j = I(gx + dx, gy + dy);
      if (!o || o.id !== d.to) throw new Error(`keep ${z.id}: exit ${ch} at ${x},${y} leads to ${d.to}, but ${o ? o.id : 'nothing'} lies there`);
      z.keptExits.push({ i: I(gx, gy), j, ch, o, dd });
      if (o.kept) continue;
      const olg = (legendOf[o.key] = legendOf[o.key] || {}), on = walk(gx + dx, gy + dy) && !isLegend(gx + dx, gy + dy) ? CH[j] : groundCh(j);
      if (FIX[j] && !walk(gx + dx, gy + dy)) throw new Error(`keep ${z.id}: exit ${ch} meets ${o.id}'s fixed ${CH[j]} at ${gx + dx},${gy + dy}`);
      if (olg[d.at] && (olg[d.at].kind !== 'stairs' || olg[d.at].to !== z.id)) throw new Error(`keep ${z.id}: exit letter ${d.at} is taken in ${o.id}`);
      olg[d.at] = { kind: 'stairs', to: z.id, at: ch, edge: true, sprite: 'none', label: `${DIRN[OPP[dd]]}, to ${z.over.name}`, on: on === '.' ? undefined : on };
      CH[j] = d.at; FIX[j] = 1; CLS[j] = 'ground'; RIM[j] = 0; SEAL[j] = 0;
    }
  }
}
function applyOverlays() {
  for (const ov of L.overlays || []) {
    const z = Object.values(zones).find((q) => q.id === ov.place);
    if (!z) throw new Error(`overlay: no place ${ov.place}`);
    const lg = (legendOf[z.key] = legendOf[z.key] || {});
    for (const [k, d] of Object.entries(ov.legend || {})) { if (lg[k] && JSON.stringify(lg[k]) !== JSON.stringify(d)) throw new Error(`overlay ${ov.place}: legend "${k}" is taken`); lg[k] = Object.assign({}, d); }
    ov.rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === ' ') return;
      const px = ov.at[0] + x, py = ov.at[1] + y;
      if (px < 0 || py < 0 || px >= N || py >= N) throw new Error(`overlay ${ov.place}: ${px},${py} is off the place`);
      const i = I(z.c * N + px, z.r * N + py); CH[i] = c; FIX[i] = 1; setCls(i);
    }));
  }
}
function checkKept() {
  for (const z of Object.values(zones)) for (const e of z.keptExits || []) {
    const gx = e.j % GW, gy = Math.floor(e.j / GW);
    if (!walk(gx, gy)) { console.error(`keep ${z.id}: exit ${e.ch} no longer meets a walkable square of ${e.o.id} at ${gx},${gy}`); process.exit(1); }
    (exitsOf[z.key] = exitsOf[z.key] || []).push(e.ch); (exitsOf[e.o.key] = exitsOf[e.o.key] || []).push(CH[e.j]);
  }
}
for (const s of sites) stampSite(s);
keepPlaces();
// ---- Bands: game regions over the biome regions (PLAN 3.2, OVERWORLD §5) ----------------------------------------------------
// The layout's `bands:` list, each a lon/lat `box` with a noise `edge` (squares) and `rules`, run in order, after the sites
// are stamped and before the roads (so a road keeps round a cenote). A rule never touches a stamped square (FIX), a
// canyon's walls (SEAL) or a caldera's rim, and only the classes it names:
//   {set: class, from: [classes], reg: [regions], coast: squares from the sea (at most), inland: (at least; 12+ is far),
//    elev: [lo, hi] km, rim: squares kept clear of a place's edge, share: 0-1 (patchiness),
//    shore: true (water squares beside land only), block: true (whole 2x2 blocks: a cliff set), apart: [classes none of which may touch the block]}  e.g. dune, thorn, salt, heath
//   {frost: true}   above `terrain.frost.elev`: ground, woods, hills and swamp snow, forest snow pines (`chars.snowwood`), lakes ice (no trees: the scatter's
//                   snow table is the region's own); `terrain.frost.glacier`, if set, makes the ground above that height
//                   glacier (a wall, in the whole 2x2 blocks the elevation is read by; the later passes cut ways through)
//   {pit: cenote|sinkhole, on: [classes], reg: [regions], density: per eligible square, size: [min, max] squares of water across}
//                   a pit of water (its region's lake letter; nobody walks it) ringed by `chars.cenote`, all on whole 2x2
//                   blocks (the rim is a cliff set); none within 10 squares of another, nor within 3 of a place's edge. A sinkhole is the same ground (its centre is water
//                   for now; its trap, `terrain: pit`, is 3.2's later part).
const BANDS = L.bands || [];
const FROSTC = TER.frost || null;
const COAST = new Int16Array(GW * GH).fill(99);          // squares (four-way) from the sea
{
  const q = [];
  for (let i = 0; i < GW * GH; i++) if (CLS[i] === 'ocean') { COAST[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % GW, y = Math.floor(i / GW); if (COAST[i] >= 12) continue;
    for (const [dx, dy] of NEAR4) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = I(nx, ny); if (COAST[j] > COAST[i] + 1) { COAST[j] = COAST[i] + 1; q.push(j); } } }
}
const bandSquares = (b, bi) => {
  // `boxes`: a band over several boxes (a zone of slots not in one rectangle); the union of each box's squares.
  if (b.boxes) { const all = new Set(); b.boxes.forEach((box) => { for (const i of bandSquares({ ...b, boxes: null, box }, bi)) all.add(i); }); return [...all]; }
  const out = [], [lo0, lo1, la0, la1] = b.box, e = b.edge ?? 3;
  const x0 = Math.max(0, Math.floor((lo0 - lon0) * spd - e)), x1 = Math.min(GW - 1, Math.ceil((lo1 - lon0) * spd + e));
  const y0 = Math.max(0, Math.floor((lat0 - la1) * spd - e)), y1 = Math.min(GH - 1, Math.ceil((lat0 - la0) * spd + e));
  for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
    if (!zoneAt(gx, gy)) continue;
    const lon = lonOf(gx), lat = latOf(gy), m = Math.min(lon - lo0, lo1 - lon, lat - la0, la1 - lat) * spd;
    if (m + (fbm(gx / 7, gy / 7, 300 + bi) - 0.5) * 4 * e > 0) out.push(I(gx, gy));
  }
  return out;
};
const bandFree = (i) => !FIX[i] && !SEAL[i] && !RIM[i] && !PLAIN[i];
const SNOWABLE = new Set(['ground', 'dry', 'woods', 'forest', 'hill', 'swamp']);
const pitsAt = [];
const BLOCKPREV = new Map();
const BANDPREV = new Map();                              // squares a plain `set` rule changed: what they were                             // squares a `block` rule set: what they were, and the set
const bandLog = [];
const BANDID = new Int8Array(GW * GH).fill(-1);          // the smallest band (by box) over each square: its wander list and standing foes
// Zones (docs/world/ZONES.md): a band with its own `scatter` ({class: {prop: rate}}, over the region's tables) and no
// `wander` sets the props of the squares it is the smallest such band over, not their foes.
const ZONEID = new Int8Array(GW * GH).fill(-1);
const bandArea = (b) => (b.boxes || [b.box]).reduce((a, x) => a + (x[1] - x[0]) * (x[3] - x[2]), 0);
BANDS.forEach((b, bi) => {
  const sq = bandSquares(b, bi), count = {};
  if (b.scatter) { for (const i of sq) if (ZONEID[i] < 0 || bandArea(b) < bandArea(BANDS[ZONEID[i]])) ZONEID[i] = bi; }
  if (b.wander || !b.scatter) for (const i of sq) if (BANDID[i] < 0 || bandArea(b) < bandArea(BANDS[BANDID[i]])) BANDID[i] = bi;
  const bump = (k, n = 1) => { count[k] = (count[k] || 0) + n; };
  (b.rules || []).forEach((r, ri) => {
    const regs = r.reg ? new Set(r.reg) : null;
    if (r.set) {
      const from = new Set(r.from || []), inSq = new Set(sq);
      const fits = (i) => {
        const gx = i % GW, gy = Math.floor(i / GW);
        if (!inSq.has(i) || !bandFree(i) || !from.has(CLS[i]) || (regs && !regs.has(REG[i]))) return false;
        if (r.coast != null && COAST[i] > r.coast) return false;
        if (r.inland != null && COAST[i] < r.inland) return false;
        if (r.shore && !NEAR4.some(([dx, dy]) => { const nx = gx + dx, ny = gy + dy; return nx >= 0 && ny >= 0 && nx < GW && ny < GH && !['ocean', 'lake', 'river', 'stream', r.set].includes(CLS[I(nx, ny)]); })) return false;
        if (r.rim != null && Math.min(gx % N, gy % N, N - 1 - gx % N, N - 1 - gy % N) < r.rim) return false;
        if (r.elev && (ELEV[i] < r.elev[0] || ELEV[i] > r.elev[1])) return false;
        return true;
      };
      const patch = (gx, gy) => r.share == null || fbm(gx / 6, gy / 6, 320 + bi * 7 + ri, 2) < 0.5 + (r.share - 0.5) * 0.5;
      if (r.block) {
        // A cliff set: whole 2x2 blocks on the even grid, all four squares fit, or none.
        const seen = new Set(), prev = new Map();
        for (const i of sq) {
          const bx = (i % GW) & ~1, by = Math.floor(i / GW) & ~1, k = I(bx, by);
          if (seen.has(k)) continue; seen.add(k);
          if (bx + 1 >= GW || by + 1 >= GH || !patch(bx, by)) continue;
          const four = [I(bx, by), I(bx + 1, by), I(bx, by + 1), I(bx + 1, by + 1)];
          if (!four.every(fits)) continue;
          if (r.apart) { let near = false; for (let y = by - 1; y <= by + 2 && !near; y++) for (let x = bx - 1; x <= bx + 2; x++) if (x >= 0 && y >= 0 && x < GW && y < GH && r.apart.includes(CLS[I(x, y)])) { near = true; break; } if (near) continue; }
          for (const j of four) { prev.set(j, [CLS[j], CH[j]]); BLOCKPREV.set(j, [CLS[j], CH[j], r.set]); }
          for (const j of four) { CLS[j] = r.set; CH[j] = chOf(j, r.set); bump(r.set); }
        }
        // Blocks meeting only at a corner have no tile: put the later one back.
        const on = (bx, by) => bx >= 0 && by >= 0 && bx < GW && by < GH && CLS[I(bx, by)] === r.set && prev.has(I(bx, by));
        for (const k of [...prev.keys()]) {
          const bx = k % GW, by = Math.floor(k / GW);
          if ((bx & 1) || (by & 1) || !on(bx, by)) continue;
          for (const [dx, dy] of [[2, 2], [-2, 2]]) {
            if (!on(bx + dx, by + dy) || on(bx + dx, by) || on(bx, by + dy)) continue;
            const ox = bx + dx, oy = by + dy;
            for (const j of [I(ox, oy), I(ox + 1, oy), I(ox, oy + 1), I(ox + 1, oy + 1)]) { const [c, h] = prev.get(j); CLS[j] = c; CH[j] = h; bump(r.set, -1); }
          }
        }
      } else for (const i of sq) {
        if (!fits(i) || !patch(i % GW, Math.floor(i / GW))) continue;
        if (!BANDPREV.has(i)) BANDPREV.set(i, [CLS[i], CH[i]]);
        CLS[i] = r.set; CH[i] = chOf(i, r.set); bump(r.set);
      }
    } else if (r.frost) {
      if (!FROSTC) throw new Error(`band ${b.id}: frost rule, but no terrain.frost`);
      for (const i of sq) {
        if (!bandFree(i)) continue;
        const x = i % GW, y = Math.floor(i / GW), bx = x & ~1, by = y & ~1;
        const el = Math.max(ELEV[I(bx, by)], ELEV[I(bx + 1, by)], ELEV[I(bx, by + 1)], ELEV[I(bx + 1, by + 1)]);
        if (el < FROSTC.elev || CLS[i] === 'ocean') continue;
        FROST[i] = 1;
        if (SNOWABLE.has(CLS[i]) && FROSTC.glacier != null && el >= FROSTC.glacier) { CLS[i] = 'glacier'; CH[i] = chOf(i, 'glacier'); bump('glacier'); }
        else if (CLS[i] === 'forest' && RG[REG[i]].chars.snowwood) { CLS[i] = 'snowwood'; CH[i] = chOf(i, 'snowwood'); bump('snowwood'); }
        else if (SNOWABLE.has(CLS[i])) { CLS[i] = 'snow'; CH[i] = chOf(i, 'snow'); bump('snow'); }
        else if (CLS[i] === 'lake') { CLS[i] = 'ice'; CH[i] = chOf(i, 'ice'); bump('ice'); }
      }
    } else if (r.pit) {
      // The rim is a cliff set (tileset `cenote`, like the forest's): whole 2x2 blocks on the even grid. So the water is whole
      // blocks (`size`: squares across, snapped to blocks, 2-4 -> one or two) and the rim a block-wide ring round it.
      const on = new Set(r.on || ['ground', 'dry']), [s0, s1] = r.size || [2, 4];
      const ok = (i) => bandFree(i) && on.has(CLS[i]) && (!regs || regs.has(REG[i]));
      const cand = sq.filter(ok), area = cand.length, want = area * (r.density || 0.0005);
      const n = Math.floor(want) + (hash(bi, ri, 401) < want % 1 ? 1 : 0);
      cand.sort((a, c) => hash(a % GW, Math.floor(a / GW), 403) - hash(c % GW, Math.floor(c / GW), 403));
      let placed = 0;
      for (const c of cand) {
        if (placed >= n) break;
        const gx = c % GW, gy = Math.floor(c / GW);
        const wbw = Math.max(1, Math.round((s0 + Math.floor(hash(gx, gy, 411) * (s1 - s0 + 1))) / 2)), wbh = Math.max(1, Math.round((s0 + Math.floor(hash(gx, gy, 412) * (s1 - s0 + 1))) / 2));
        const tw = (wbw + 2) * 2, th = (wbh + 2) * 2, ox = (gx & ~1) - Math.floor(tw / 4) * 2, oy = (gy & ~1) - Math.floor(th / 4) * 2;
        const ex = ox % N, ey = oy % N; if (ex < 3 || ey < 3 || ex + tw > N - 3 || ey + th > N - 3) continue;
        if (pitsAt.some(([px, py]) => Math.hypot(px - (ox + tw / 2), py - (oy + th / 2)) < 10)) continue;
        let fits = true;
        for (let y = oy - 1; y <= oy + th && fits; y++) for (let x = ox - 1; x <= ox + tw; x++) if (!zoneAt(x, y) || !ok(I(x, y))) { fits = false; break; }
        if (!fits) continue;
        for (let y = oy; y < oy + th; y++) for (let x = ox; x < ox + tw; x++) {
          const i = I(x, y), bxr = (x - ox) >> 1, byr = (y - oy) >> 1;
          if (bxr >= 1 && bxr <= wbw && byr >= 1 && byr <= wbh) { CLS[i] = 'lake'; CH[i] = chOf(i, 'lake'); FIX[i] = 1; }
          else { CLS[i] = 'cenote'; CH[i] = chOf(i, 'cenote'); }
        }
        // Its flat limestone top: a square-wide ring round the rim (the rim takes it for its own top; tileset `limestone`).
        for (let y = oy - 1; y <= oy + th; y++) for (let x = ox - 1; x <= ox + tw; x++) {
          if (x >= ox && x < ox + tw && y >= oy && y < oy + th) continue;
          const i = I(x, y); CLS[i] = 'limestone'; CH[i] = chOf(i, 'limestone');
        }
        pitsAt.push([ox + tw / 2, oy + th / 2]); placed++; bump(r.pit);
      }
    }
  });
  bandLog.push(`${b.id}: ${sq.length} squares; ` + (Object.entries(count).map(([k, v]) => `${v} ${k}`).join(', ') || 'nothing'));
});
// Band patches too small to read as ground (the art pass, 2026-12-07): a corner-tile ground in a patch of fewer than
// `terrain.minPatch` squares (default 8) draws as a rounded pillow; such a patch goes back to what it was.
{
  const MIN = TER.minPatch ?? 8, seen = new Uint8Array(GW * GH);
  let n = 0;
  for (const s0 of BANDPREV.keys()) {
    if (seen[s0] || !BANDPREV.has(s0)) continue;
    const k = CLS[s0], comp = [s0], q = [s0]; seen[s0] = 1;
    while (q.length) { const i = q.pop(), x = i % GW; for (const d of [1, -1, GW, -GW]) { const j = i + d; if (j < 0 || j >= GW * GH || seen[j] || CLS[j] !== k || !BANDPREV.has(j) || Math.abs((j % GW) - x) > 1) continue; seen[j] = 1; comp.push(j); q.push(j); } }
    if (comp.length >= MIN) continue;
    // Not beside a cliff block: a cliff corner's tile needs one ground below it, and putting a patch back can make two.
    if (comp.some((i) => { const x = i % GW, y = Math.floor(i / GW); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const j = I(x + dx, y + dy); if (x + dx >= 0 && y + dy >= 0 && x + dx < GW && y + dy < GH && BLOCKPREV.has(j)) return true; } return false; })) continue;
    for (const i of comp) { const [c, h] = BANDPREV.get(i); CLS[i] = c; CH[i] = h; n++; }
  }
  console.log(`${n} squares of small band patches put back`);
}
for (const l of bandLog) console.log('band ' + l);

// ---- The plan's ground (the layout's `plan.types`) ---------------------------------------------------------------------
// Each square of open ground takes its type's `fill`, or its `patch` ([class, letter, share]) where a broad noise falls
// under the share, so patches are blobs several squares across. Woods keep their trees on the fill. Hills keep their
// class (props) in the type's `hill` letter (`fill`: the fill; none: the region's hillside); swamp stays only in a
// `wet` type. `blocks`: the cliff sets (mesa, chalk) that stay; others go to
// the fill, block by block. Stamped squares, canyon walls, calderas' rims, water, rock, roads, snow and salt stay; sand
// and dunes stay on the coast (`terrain`'s beach).
if (PLAN) {
  const OPEN = new Set(PLAN.open || []), BLOCKS = new Set(['mesa', 'chalk']), WET = new Set(['swamp', 'swampgrass']);
  const PS = PLAN.patch || {}, scale = PS.scale ?? 9, clear = PS.clear ?? 5;
  // Squares from the nearest edge between types (four-way, up to `patch.clear`): no patch nearer an edge than that, so
  // where two types meet there are two grounds, not four.
  const EDGE = new Uint8Array(GW * GH).fill(255), q = [];
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const i = I(gx, gy), t = PLANT[i]; if (t < 0) continue;
    if (NEAR4.some(([dx, dy]) => { const x = gx + dx, y = gy + dy; return x >= 0 && y >= 0 && x < GW && y < GH && PLANT[I(x, y)] >= 0 && PLANT[I(x, y)] !== t; })) { EDGE[i] = 0; q.push(i); }
  }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % GW, y = Math.floor(i / GW); if (EDGE[i] >= clear) continue;
    for (const [dx, dy] of NEAR4) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = I(nx, ny); if (EDGE[j] > EDGE[i] + 1) { EDGE[j] = EDGE[i] + 1; q.push(j); } } }
  const count = {};
  // Patches as blobs (ART-PLAN.md §3): the squares a patch may take (OPENSQ) and those its noise wants (WANT), then
  // closed and opened (3x3, `passes` times: no notch, neck or spur under three wide), then pieces under `min` squares
  // dropped. A square no patch may take counts as neither.
  const OPENSQ = new Uint8Array(GW * GH), WANT = new Uint8Array(GW * GH);
  const around = (A, i, v) => { const x = i % GW, y = Math.floor(i / GW); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = I(nx, ny); if (OPENSQ[j] && PLANT[j] === PLANT[i] && A[j] === v) return true; } return false; };
  const morph = (v) => { const B = WANT.slice(); for (let i = 0; i < GW * GH; i++) if (OPENSQ[i] && B[i] !== v && around(B, i, v)) WANT[i] = v; };
  const shapePatches = () => {
    for (let n = 0; n < (PS.passes ?? 2); n++) { morph(1); morph(0); morph(0); morph(1); }   // close, then open
    const seen = new Uint8Array(GW * GH); let cut = 0;
    for (let s0 = 0; s0 < GW * GH; s0++) {
      if (!WANT[s0] || seen[s0]) continue;
      const comp = [s0]; seen[s0] = 1;
      for (let h = 0; h < comp.length; h++) for (const [dx, dy] of NEAR4) { const x = comp[h] % GW + dx, y = Math.floor(comp[h] / GW) + dy; if (x < 0 || y < 0 || x >= GW || y >= GH) continue; const j = I(x, y); if (WANT[j] && !seen[j] && PLANT[j] === PLANT[s0]) { seen[j] = 1; comp.push(j); } }
      if (comp.length < (PS.min ?? 8)) { for (const i of comp) WANT[i] = 0; cut++; }
    }
    for (let i = 0; i < GW * GH; i++) if (OPENSQ[i] && WANT[i]) { const T = PLAN.types[PTYPES[PLANT[i]]]; CLS[i] = T.patch[0]; CH[i] = T.patch[1]; }
    return cut;
  };
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const i = I(gx, gy), t = PLANT[i]; if (t < 0 || !zoneAt(gx, gy) || FIX[i] || SEAL[i] || RIM[i]) continue;
    const T = PLAN.types[PTYPES[t]], k = CLS[i];
    const fill = () => { CLS[i] = T.fill[0]; CH[i] = T.fill[1]; };
    const pick = () => {
      fill();
      if (T.patch && EDGE[i] >= clear) { OPENSQ[i] = 1; if (fbm(gx / scale, gy / scale, 700 + t, 2) < 0.5 + (T.patch[2] - 0.5) * (PS.spread ?? 0.45)) WANT[i] = 1; }
      count[PTYPES[t]] = (count[PTYPES[t]] || 0) + 1;
    };
    if (BLOCKS.has(k)) {
      // The block's type is its top-left square's: a block goes or stays whole.
      const bt = PLANT[I(gx & ~1, gy & ~1)]; if (bt >= 0 && !(PLAN.types[PTYPES[bt]].blocks || []).includes(k)) { CLS[i] = PLAN.types[PTYPES[bt]].fill[0]; CH[i] = PLAN.types[PTYPES[bt]].fill[1]; }
      continue;
    }
    if (k === 'woods') { CH[i] = T.fill[1]; continue; }
    if (PLAIN[i]) { if (OPEN.has(k) || k === 'hill' || WET.has(k)) fill(); continue; }
    if ((k === 'sand' && COAST[i] <= 2) || (k === 'dune' && COAST[i] <= 6)) continue;
    if (k === 'hill') { if (T.hill === 'fill') fill(); else CH[i] = T.hill || RG[T.region].chars.hill; continue; }
    if (OPEN.has(k) || (!T.wet && WET.has(k))) pick();
    else if (WET.has(k)) CH[i] = chOf(i, k);
  }
  const small = shapePatches();
  console.log(`plan: ${small} small patches dropped; ` + Object.entries(count).map(([k, v]) => `${k} ${v}`).join(', '));
}

// ---- Falls: where a river or a stream drops `terrain.falls.drop` km or more from one cell to the next, flowing south (the
// cascade's art falls down the screen), a waterfall on its square where the land is halfway down, in a notch of cliff
// two squares either side and two up; none within `apart` squares of another.
if (TER.falls) {
  const F = TER.falls, fch = F.char, def = { kind: 'prop', sprite: F.sprite || 'waterfall', label: F.label || 'A waterfall' };
  let nFalls = 0; const fallsAt = [];
  for (const k of continent) {
    const c = cells.get(k); if (c.flow_to < 0 || (c.strahler < (STREAM.strahler ?? 2) && !c.lake)) continue;
    const d = cells.get(c.flow_to); if (!d || (c.lake && d.lake) || c.elev - d.elev < (F.drop ?? 0.4)) continue;
    const [x0, y0] = [(c.lon - lon0) * spd, (lat0 - c.lat) * spd], [x1, y1] = [(d.lon - lon0) * spd, (lat0 - d.lat) * spd];
    if (y1 - y0 < Math.abs(x1 - x0) * 0.7) continue;
    const mid = (c.elev + d.elev) / 2;
    let best = null;
    for (let t = 0; t <= 1; t += 0.05) { const e = field(c.lon + (d.lon - c.lon) * t, c.lat + (d.lat - c.lat) * t, 'elev'); if (!best || Math.abs(e - mid) < best.e) best = { e: Math.abs(e - mid), t }; }
    const fx = x0 + (x1 - x0) * best.t, fy = y0 + (y1 - y0) * best.t;
    let sq = null;
    for (let gy = Math.floor(fy - 3); gy <= fy + 3; gy++) for (let gx = Math.floor(fx - 3); gx <= fx + 3; gx++) {
      const i = I(gx, gy), z = zoneAt(gx, gy), ex = gx % N, ey = gy % N;
      if (!z || !['river', 'stream'].includes(CLS[i]) || FIX[i] || ex < 3 || ey < 3 || ex > N - 4 || ey > N - 2) continue;
      // Land on both sides of it, here and a square up (not a stream's mouth into a lake).
      const dryAt = (dx, dy) => !['river', 'stream', 'lake', 'ocean', 'swamp'].includes(CLS[I(gx + dx, gy + dy)]);
      if (!(dryAt(-1, 0) && dryAt(1, 0) && (dryAt(-1, -1) || dryAt(-2, -1)) && (dryAt(1, -1) || dryAt(2, -1)))) continue;
      const dd = Math.hypot(gx + 0.5 - fx, gy + 0.5 - fy); if (!sq || dd < sq.d) sq = { d: dd, gx, gy, z };
    }
    if (!sq || fallsAt.some(([x, y]) => Math.hypot(x - sq.gx, y - sq.gy) < (F.apart ?? 8))) continue;
    fallsAt.push([sq.gx, sq.gy]);
    for (let dy = -2; dy <= 0; dy++) for (const dx of [-2, -1, 1, 2]) {
      const i = I(sq.gx + dx, sq.gy + dy);
      if (!zoneAt(sq.gx + dx, sq.gy + dy) || !sameZoneXY(sq.gx, sq.gy, sq.gx + dx, sq.gy + dy) || FIX[i] || PLAIN[i] || ['river', 'stream', 'lake', 'ocean'].includes(CLS[i])) continue;
      CLS[i] = 'mountain'; CH[i] = chOf(i, 'mountain');
    }
    const lg = (legendOf[sq.z.key] = legendOf[sq.z.key] || {});
    if (lg[fch] && lg[fch].sprite !== def.sprite) throw new Error(`falls: the letter ${fch} is taken in ${sq.z.id}`);
    lg[fch] = { ...def, on: CH[I(sq.gx, sq.gy)] };
    CH[I(sq.gx, sq.gy)] = fch; FIX[I(sq.gx, sq.gy)] = 1; nFalls++;
  }
  console.log(`${nFalls} falls`);
}

// ---- Roads -------------------------------------------------------------------------------------------------------------
// A binary heap for the searches.
class Heap { constructor() { this.a = []; } push(p, v) { const a = this.a; a.push([p, v]); let i = a.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (a[j][0] <= a[i][0]) break; [a[i], a[j]] = [a[j], a[i]]; i = j; } } pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m; } } return top; } get size() { return this.a.length; } }
const COST = { thorn: 1.2, snow: 1.5, ice: 1.6, glacier: 30, dune: 1.4, salt: 1, cenote: 6, ground: 1, gorge: 1, dry: 1, sand: 1.2, woods: 1.4, hill: 1.6, swamp: 2.5, stream: 1.6, forest: 3, river: 7, lake: 14, mountain: 18, ledge: 60, summit: Infinity, ocean: Infinity, road: 0.35, bridge: 0.5, ford: 0.5 };
function stepCost(gx, gy) {
  const z = zoneAt(gx, gy); if (!z) return Infinity;
  const i = I(gx, gy);
  if (SEAL[i]) return Infinity;
  let c;
  if (FIX[i]) c = walk(gx, gy) && !isLegend(gx, gy) ? (CLS[i] === 'road' ? 0.35 : 1) : Infinity;
  else c = RIM[i] ? Infinity : (COST[CLS[i]] ?? 2);
  const ex = gx % N, ey = gy % N;
  if (ex === 0 || ey === 0 || ex === N - 1 || ey === N - 1) c += 3;   // not along the edges
  // Open ground costs more or less by a slow noise, so over flat land a road bends along the cheap hollows instead of
  // running ruler-straight; an old road (cost below 1) is still followed.
  return c >= 1 && c < Infinity ? c * (0.35 + 0.8 * fbm(gx / 9, gy / 9, 31) + 0.6 * vnoise(gx / 2.5, gy / 2.5, 37)) : c;
}
// A state is a square and the way it was entered (0-3, 4 a start), so a way over water (a bridge: layPath) runs straight
// from bank to bank: no turn on a square to be bridged, so no bridge bends, ends in the water or runs beside another.
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIST = new Float64Array(GW * GH * 5), PREV = new Int32Array(GW * GH * 5);
const toBridge = (i) => !FIX[i] && (['river', 'lake', 'ocean'].includes(CLS[i]) || wetCh(CH[i]));
// Cheapest way from any start to a square isGoal accepts; a goal square may be entered whatever it costs.
function search(starts, isGoal, costFn) {
  DIST.fill(Infinity); PREV.fill(-1);
  const h = new Heap();
  for (const [x, y] of starts) { const s = I(x, y) * 5 + 4; DIST[s] = 0; h.push(0, s); }
  while (h.size) {
    const [d, s] = h.pop(); if (d > DIST[s]) continue;
    const i = Math.floor(s / 5), dir = s % 5, x = i % GW, y = Math.floor(i / GW);
    if (isGoal(x, y, i)) { const p = []; for (let k = s; k >= 0; k = PREV[k]) p.push(Math.floor(k / 5)); return p.reverse(); }
    const wetHere = dir < 4 && toBridge(i);
    for (let nd4 = 0; nd4 < 4; nd4++) {
      if (wetHere && nd4 !== dir) continue;
      const [dx, dy] = DIRS[nd4], nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const j = I(nx, ny), t = j * 5 + nd4;
      let c = costFn(nx, ny); if (c === Infinity) { if (!isGoal(nx, ny, j)) continue; c = 1; }
      const nd = d + c;
      if (nd < DIST[t]) { DIST[t] = nd; PREV[t] = s; h.push(nd, t); }
    }
  }
  return null;
}
// The bridge letter for each water letter (rules.yaml game.ground: a bridge's `under`).
const BRIDGE_OVER = {};
for (const [ch, g] of Object.entries(GROUND)) if (g.under && g.tile === 'bridge' && !BRIDGE_OVER[g.under]) BRIDGE_OVER[g.under] = ch;
// Lay a path: a road (its region's road letter; a ford over a river, a bridge over a lake) or a way cut ('ground').
function layPath(p, how) {
  for (const i of p) {
    if (FIX[i]) continue;
    if (isCliff(i)) for (const j of blockOf(i)) if (!FIX[j] && isCliff(j)) clearSq(j);
    if (CH[i] === '▪') { cutRim(i); RIM[i] = 0; if (how === 'ground') { if (!walkCh(CH[i])) CH[i] = groundCh(i); continue; } }
    const was = CLS[i];
    RIM[i] = 0;
    if (['river', 'lake', 'ocean'].includes(was) || wetCh(CH[i])) { CH[i] = BRIDGE_OVER[CH[i]] || chOf(i, 'bridge'); CLS[i] = 'bridge'; }
    else if (was === 'stream' && how === 'road') { CH[i] = chOf(i, 'ford'); CLS[i] = 'ford'; }
    else if (how === 'road') { CH[i] = chOf(i, 'road'); CLS[i] = 'road'; }
    else if (!walkCh(CH[i])) { CH[i] = groundCh(i); CLS[i] = 'ground'; }
  }
}
let roadsLaid = 0;
const siteById = Object.fromEntries(sites.map((s) => [s.id, s]));
for (const s of sites) for (const t of s.road || []) {
  const T = siteById[t]; if (!T) throw new Error(`site ${s.id}: road to unknown site ${t}`);
  const goals = new Set(siteAnchor[t].map(([x, y]) => I(x, y)));
  const isGoal = (x, y, i) => goals.has(i), p = search(siteAnchor[s.id], isGoal, (x, y) => (YARD[I(x, y)] ? Infinity : stepCost(x, y))) || search(siteAnchor[s.id], isGoal, stepCost);
  if (!p) { console.warn(`no road from ${s.id} to ${t}`); continue; }
  layPath(p, 'road'); roadsLaid++;
}

// ---- Ferries: a landing at each end (a `stairs` to the other's place, arriving on its landing); OVERWORLD.md §4 -------
const WATER = new Set(['river', 'lake', 'ocean']);
// Open water, not a pool in the swamp: 60 squares or more in one piece.
const poolSize = new Map();
const openWater = (x, y) => {
  if (!zoneAt(x, y) || !WATER.has(CLS[I(x, y)])) return false;
  if (!poolSize.has(I(x, y))) {
    const q = [I(x, y)], seen = new Set(q);
    for (let h = 0; h < q.length; h++) { const cx = q[h] % GW, cy = Math.floor(q[h] / GW); for (const [dx, dy] of NEAR4) { const j = I(cx + dx, cy + dy); if (!seen.has(j) && zoneAt(cx + dx, cy + dy) && WATER.has(CLS[j])) { seen.add(j); q.push(j); } } }
    for (const j of q) poolSize.set(j, q.length);
  }
  return poolSize.get(I(x, y)) >= 60;
};
for (const f of L.ferries || []) {
  const ends = f.ends.map((id, k) => {
    const s = siteById[id]; if (!s) throw new Error(`ferry: unknown site ${id}`);
    // The walkable square nearest the site, outside every stamp, with open water south of it: the barge's picture is a
    // dock with the boat below, so it hangs over the water (`lift`).
    const seen = new Set(), q = siteAnchor[id].map(([x, y]) => I(x, y));
    for (const i of q) seen.add(i);
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % GW, y = Math.floor(i / GW);
      if (!FIX[i] && walk(x, y) && !isLegend(x, y) && x % N && y % N && x % N < N - 1 && y % N < N - 1 && CLS[i] !== 'road' && [[0, 1], [-1, 1], [1, 1], [0, 2], [-1, 2], [1, 2]].every(([dx, dy]) => openWater(x + dx, y + dy) && !FIX[I(x + dx, y + dy)])) return { s, i, x, y, z: zoneAt(x, y), ch: f.letters[k] };
      for (const [dx, dy] of NEAR4) { const nx = x + dx, ny = y + dy, j = I(nx, ny); if (!seen.has(j) && zoneAt(nx, ny) && (walk(nx, ny) || FIX[j])) { seen.add(j); q.push(j); } }
    }
    throw new Error(`ferry: no landing by water near ${id}`);
  });
  ends.forEach((e, k) => {
    const o = ends[1 - k], lg = (legendOf[e.z.key] = legendOf[e.z.key] || {});
    if (lg[e.ch]) throw new Error(`ferry: the letter ${e.ch} is taken in ${e.z.id}`);
    lg[e.ch] = { kind: 'stairs', to: o.z.id, at: o.ch, sprite: f.sprite, lift: f.lift, label: f.label, on: CH[e.i] };
    CH[e.i] = e.ch; FIX[e.i] = 1;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx || dy) FIX[I(e.x + dx, e.y + dy)] = FIX[I(e.x + dx, e.y + dy)] || 1;   // no tree in the landing's way
    console.log(`ferry: ${e.s.id} landing ${e.z.id} [${e.x % N},${e.y % N}]`);
  });
}

// ---- A lone stream square in the swamp (blue in the green water) is marsh -----------------------------------------------
for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
  const i = I(gx, gy);
  if (CH[i] !== '_' || FIX[i] || !zoneAt(gx, gy)) continue;
  const near = NEAR4.map(([dx, dy]) => CH[I(gx + dx, gy + dy)]);
  if (near.includes('≋') && !near.some((c) => c === '_' || c === '~')) CH[i] = '≈';
}

// ---- Dry buffers (ART-IMPROVEMENT.md G5) -------------------------------------------------------------------------------
// `terrain.buffers: [{of, set, from}]`: a square of a `from` class beside (eight-way) an `of` square becomes `set` (the
// ground `of`'s sheet is drawn over), so the badlands don't meet the grass at a three-ground corner. Stamped squares,
// town margins and canyon walls stay.
for (const b of TER.buffers || []) {
  const from = new Set(b.from), got = [];
  for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
    const i = I(gx, gy);
    if (!zoneAt(gx, gy) || !from.has(CLS[i]) || FIX[i] || PLAIN[i] || SEAL[i]) continue;
    if (NEAR8.some(([dx, dy]) => zoneAt(gx + dx, gy + dy) && CLS[I(gx + dx, gy + dy)] === b.of)) got.push(i);
  }
  for (const i of got) { CLS[i] = b.set; CH[i] = chOf(i, b.set); }
  console.log(`buffers: ${got.length} squares ${b.set} round ${b.of}`);
}

// ---- Shoals: a ring of shallows off the land (ART-IMPROVEMENT.md G1) ---------------------------------------------------
// `terrain.shoal: {char, not: [classes]}`: each sea square beside land (four-way) becomes `char` (wadeable, drawn as
// lake water: the sea's and the sand's sheets are both made over it), unless a square round it (eight-way) is a cliff, a class in `not` (a marsh or mangrove
// coast), stamped, or a town's margin (a harbour), or the sea is frozen.
if (TER.shoal) {
  const not = new Set(TER.shoal.not || []), got = [], by = {};
  const land = (j) => walkCh(CH[j]) && !SEA.has(CLS[j]) && !['river', 'stream', 'ford', 'bridge'].includes(CLS[j]);
  for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
    const i = I(gx, gy);
    if (!zoneAt(gx, gy) || CLS[i] !== 'ocean' || FIX[i] || FROST[i]) continue;
    if (!NEAR4.some(([dx, dy]) => zoneAt(gx + dx, gy + dy) && land(I(gx + dx, gy + dy)))) continue;
    let ok = true;
    for (const [dx, dy] of NEAR8) { const j = I(gx + dx, gy + dy); if (!zoneAt(gx + dx, gy + dy)) continue;
      if (isCliff(j) || not.has(CLS[j]) || FIX[j] || PLAIN[j] || CLS[j] === 'bridge') { ok = false; by[CLS[j]] = (by[CLS[j]] || 0) + 1; break; } }
    if (ok) got.push(i);
  }
  for (const i of got) { CLS[i] = 'shoal'; CH[i] = TER.shoal.char || RG[REG[i]].chars.stream; }
  console.log(`shoals: ${got.length} squares; coast kept deep beside ${Object.entries(by).map(([k, v]) => k + ' ' + v).join(', ')}`);
}

// ---- Spits (ART-IMPROVEMENT.md G3): land one square wide between two waters on an axis becomes wadeable water, shoal
// by the sea, shallows (a stream) elsewhere, so the way across stays and no sliver is drawn. `terrain.spits: true`.
// Stamped squares, roads, bridges and fords, and town margins stay. Twice: a spit cleared can leave another.
if (TER.spits) {
  const WET = new Set(['ocean', 'shoal', 'lake', 'river', 'stream']), KEEP = new Set(['road', 'bridge', 'ford']);
  const wetAt = (x, y) => zoneAt(x, y) && WET.has(CLS[I(x, y)]);
  let n = 0;
  for (let pass = 0; pass < 2; pass++) {
    const got = [];
    for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
      const i = I(gx, gy);
      if (!zoneAt(gx, gy) || WET.has(CLS[i]) || KEEP.has(CLS[i]) || FIX[i] || PLAIN[i] || SEAL[i] || isCliff(i) || !walkCh(CH[i])) continue;
      if ((wetAt(gx - 1, gy) && wetAt(gx + 1, gy)) || (wetAt(gx, gy - 1) && wetAt(gx, gy + 1))) got.push(i);
    }
    for (const i of got) {
      const x = i % GW, y = Math.floor(i / GW), sea = NEAR4.some(([dx, dy]) => zoneAt(x + dx, y + dy) && ['ocean', 'shoal'].includes(CLS[I(x + dx, y + dy)]));
      // By a lake too: the stream's shallows drawn inside a lake read as a box of another water.
      const lake = NEAR4.some(([dx, dy]) => zoneAt(x + dx, y + dy) && CLS[I(x + dx, y + dy)] === 'lake' && CH[I(x + dx, y + dy)] === chOf(I(x + dx, y + dy), 'lake'));
      if ((sea || lake) && TER.shoal) { CLS[i] = 'shoal'; CH[i] = TER.shoal.char || chOf(i, 'stream'); } else { CLS[i] = 'stream'; CH[i] = chOf(i, 'stream'); }
    }
    n += got.length;
  }
  console.log(`spits: ${n} squares to wadeable water`);
}

// ---- Inlets: still water one or two squares wide between land on an axis (a slot of sea or lake left by a town's ring or a
// beach) becomes land, sand by the sea; and a pond of one or two squares of sea, lake or shoal (left by the passes
// above) becomes the ground round it. Rivers and streams stay. Stamped squares and town margins stay. Twice.
{
  const STILL = new Set(['ocean', 'shoal', 'lake']);
  const dry = (x, y) => zoneAt(x, y) && !STILL.has(CLS[I(x, y)]) && !['river', 'stream'].includes(CLS[I(x, y)]) && !wetCh(CH[I(x, y)]);
  const still = (x, y) => zoneAt(x, y) && STILL.has(CLS[I(x, y)]) && !FIX[I(x, y)] && !SEAL[I(x, y)];
  const toLand = (i) => {
    const x = i % GW, y = Math.floor(i / GW);
    const bySea = NEAR8.some(([dx, dy]) => zoneAt(x + dx, y + dy) && ['ocean', 'shoal'].includes(CLS[I(x + dx, y + dy)]));
    if (bySea) { CLS[i] = 'sand'; CH[i] = chOf(i, 'sand'); return; }
    const cnt = {};
    for (const [dx, dy] of NEAR8) { const j = I(x + dx, y + dy); if (dry(x + dx, y + dy) && CH[j] === groundCh(j)) cnt[CH[j]] = (cnt[CH[j]] || 0) + 1; }
    const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    CLS[i] = 'ground'; CH[i] = best ? best[0] : groundCh(i);
  };
  let n = 0, ponds = 0;
  for (let pass = 0; pass < 2; pass++) {
    const got = [];
    for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
      const i = I(gx, gy);
      if (!zoneAt(gx, gy) || !STILL.has(CLS[i]) || FIX[i] || SEAL[i]) continue;
      // a run of one or two squares of it between dry land on an axis
      const run = (dx, dy) => (dry(gx - dx, gy - dy) && (dry(gx + dx, gy + dy) || (still(gx + dx, gy + dy) && dry(gx + 2 * dx, gy + 2 * dy)))) ||
        (dry(gx + dx, gy + dy) && still(gx - dx, gy - dy) && dry(gx - 2 * dx, gy - 2 * dy));
      if (run(1, 0) || run(0, 1)) got.push(i);
    }
    for (const i of got) toLand(i);
    n += got.length;
  }
  const WETC = new Set(['ocean', 'shoal', 'lake', 'river', 'stream']), seenP = new Uint8Array(GW * GH);
  for (let s0 = 0; s0 < GW * GH; s0++) {
    if (seenP[s0] || !WETC.has(CLS[s0]) || !zoneAt(s0 % GW, Math.floor(s0 / GW))) continue;
    const comp = [s0], q = [s0]; seenP[s0] = 1;
    while (q.length && comp.length < 3) { const i = q.pop(), x = i % GW; for (const d of [1, -1, GW, -GW]) { const j = i + d; if (j < 0 || j >= GW * GH || seenP[j] || !WETC.has(CLS[j]) || Math.abs((j % GW) - x) > 1) continue; seenP[j] = 1; comp.push(j); q.push(j); } }
    if (comp.length < 3 && comp.every((i) => STILL.has(CLS[i]) && !FIX[i] && !SEAL[i])) { for (const i of comp) toLand(i); ponds++; }
  }
  // Swamp of under four squares (a bog drawn as a dark box in the grass) is the ground round it.
  const seenB = new Uint8Array(GW * GH); let bogs = 0;
  for (let s0 = 0; s0 < GW * GH; s0++) {
    if (seenB[s0] || CLS[s0] !== 'swamp' || !zoneAt(s0 % GW, Math.floor(s0 / GW))) continue;
    const comp = [s0], q = [s0]; seenB[s0] = 1;
    while (q.length) { const i = q.pop(), x = i % GW; for (const d of [1, -1, GW, -GW]) { const j = i + d; if (j < 0 || j >= GW * GH || seenB[j] || CLS[j] !== 'swamp' || Math.abs((j % GW) - x) > 1) continue; seenB[j] = 1; comp.push(j); q.push(j); } }
    if (comp.length < 4 && comp.every((i) => !FIX[i] && !SEAL[i])) { for (const i of comp) { CLS[i] = 'ground'; CH[i] = groundCh(i); } bogs++; }
  }
  console.log(`inlets: ${n} squares of one-wide still water to land; ${ponds} ponds of one or two squares filled; ${bogs} bogs under four squares dried`);
}

// Terrace edges (`tiers.edges`, by the plan type's fill letter): a riser left as open mountain takes the cliff whose top
// is that ground (tools/terrace.py), so the upper level runs to the lip and the face drops to the one below. Peaks and
// the mountains of the relief keep the bare granite.
if (TIERS_ && TIERS_.edges && PLAN) {
  let n = 0;
  // Whole 2x2 blocks (the cliff sets draw nothing else), each by its north-west square's type.
  for (let gy = 0; gy < GH; gy += 2) for (let gx = 0; gx < GW; gx += 2) {
    const sq = [I(gx, gy), I(gx + 1, gy), I(gx, gy + 1), I(gx + 1, gy + 1)], i = sq[0];
    if (!sq.every((j) => TEDGE[j] && CLS[j] === 'mountain' && CH[j] === chOf(j, 'mountain')) || PLANT[i] < 0) continue;
    const e = TIERS_.edges[PLAN.types[PTYPES[PLANT[i]]].fill[1]]; if (e) { for (const j of sq) CH[j] = e; n += 4; }
  }
  // Pieces of edge the later cuts (roads, ways, canopy) left shorter than `minEdge` squares: slopes (a stump of cliff
  // reads as a pillar). Not within a square of a place's edge (worldgen has laid its ways across by then).
  const EDGES = new Set(Object.values(TIERS_.edges)), seen = new Uint8Array(GW * GH); let cut = 0;
  for (let s = 0; s < GW * GH; s++) {
    if (seen[s] || !EDGES.has(CH[s])) continue;
    const q = [s], comp = [s]; seen[s] = 1;
    while (q.length) { const i = q.pop(), x = i % GW, y = Math.floor(i / GW);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = I(nx, ny); if (seen[j] || !EDGES.has(CH[j])) continue; seen[j] = 1; q.push(j); comp.push(j); } }
    if (comp.length >= (TIERS_.minEdge ?? 16) || comp.some((i) => { const ex = (i % GW) % N, ey = Math.floor(i / GW) % N; return ex < 1 || ey < 1 || ex > N - 2 || ey > N - 2; })) continue;
    if (comp.length % 4 || comp.some((i) => TEDGE[i] === 2)) continue;   // only whole blocks; a canyon's steps stay
    for (const i of comp) { const T = PLANT[i] >= 0 ? PLAN.types[PTYPES[PLANT[i]]] : null; CLS[i] = 'hill'; CH[i] = T && T.hill && T.hill !== 'fill' ? T.hill : T && T.hill === 'fill' ? T.fill[1] : chOf(i, 'hill'); cut++; }
  }
  console.log(`tiers: ${n} terrace-edge squares, ${cut} in short pieces made slopes`);
}
// ---- One world: each place one piece of walkable ground, and every place reached from home's --------------------------
const wet = (i) => wetCh(CH[i]);
const sameZone = (x0, y0, x1, y1) => Math.floor(x0 / N) === Math.floor(x1 / N) && Math.floor(y0 / N) === Math.floor(y1 / N);
// Closing (x, y) cuts no way: the walkable squares round it stay one piece through its eight neighbours.
function locallyOne(x, y) {
  const ring = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => sameZone(x, y, a, b) && walk(a, b));
  if (!ring.length) return true;
  const key = ([a, b]) => a + ',' + b, set = new Set(ring.map(key)), seen = new Set([key(ring[0])]), q = [ring[0]];
  while (q.length) { const [a, b] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (a + dx) + ',' + (b + dy); if (set.has(k) && !seen.has(k)) { seen.add(k); q.push([a + dx, b + dy]); } } }
  return seen.size === ring.length;
}
// A square turned to water: the water beside it (a river's, a lake's or a swamp's pool).
function flood(i) {
  const n = [1, -1, GW, -GW].map((d) => CH[i + d]).find((c) => wetCh(c));
  CH[i] = n || chOf(i, 'lake'); CLS[i] = n === chOf(i, 'river') ? 'river' : 'lake';
}
// Walkable squares that touch only at a corner (tools/diagonals.js): beside water, one of them becomes water if that
// cuts nothing; else the cheaper square between is opened (a whole block of a cliff set); else one is closed.
function fixDiagonals() {
  let n = 0;
  for (let gy = 0; gy < GH - 1; gy++) for (let gx = 0; gx < GW - 1; gx++) {
    if (gx % N === N - 1 || gy % N === N - 1 || !zoneAt(gx, gy)) continue;
    const a = walk(gx, gy), b = walk(gx + 1, gy), c = walk(gx, gy + 1), d = walk(gx + 1, gy + 1);
    if (!((a && d && !b && !c) || (b && c && !a && !d))) continue;
    const walkers = (a && d ? [[gx, gy], [gx + 1, gy + 1]] : [[gx + 1, gy], [gx, gy + 1]]).filter(([x, y]) => !FIX[I(x, y)] && !isLegend(x, y));
    const blockers = a && d ? [[gx + 1, gy], [gx, gy + 1]] : [[gx, gy], [gx + 1, gy + 1]];
    if (blockers.some(([x, y]) => wet(I(x, y)))) {
      const w = walkers.find(([x, y]) => locallyOne(x, y));
      if (w) { flood(I(...w)); n++; continue; }
    }
    const opens = blockers.filter(([x, y]) => !FIX[I(x, y)] && !SEAL[I(x, y)]).sort((p, q) => (COST[CLS[I(...p)]] ?? 9) - (COST[CLS[I(...q)]] ?? 9));
    // Water opened is made bank (sand by the sea), not a one-square bridge between two corners.
    if (opens.length) { const o = I(...opens[0]);
      if (toBridge(o)) { const sea = ['ocean', 'shoal'].includes(CLS[o]) || NEAR4.some(([dx, dy]) => ['ocean', 'shoal'].includes(CLS[o + dx + dy * GW])); CLS[o] = sea ? 'sand' : 'ground'; CH[o] = sea ? chOf(o, 'sand') : groundCh(o); RIM[o] = 0; }
      else layPath([o], 'ground');
      n++; continue; }
    if (walkers.length) { flood(I(...walkers[0])); n++; }
  }
  return n;
}
// Walkable pieces within each place (not across its edges).
function components() {
  const comp = new Int32Array(GW * GH).fill(-1), sizes = [], zoneOfComp = [];
  for (let i = 0; i < GW * GH; i++) {
    const x0 = i % GW, y0 = Math.floor(i / GW);
    if (comp[i] >= 0 || !walk(x0, y0)) continue;
    const id = sizes.length; let n = 0; const q = [i]; comp[i] = id;
    while (q.length) {
      const j = q.pop(); n++; const x = j % GW, y = Math.floor(j / GW);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || !sameZone(x, y, nx, ny)) continue; const k = I(nx, ny); if (comp[k] < 0 && walk(nx, ny)) { comp[k] = id; q.push(k); } }
    }
    sizes.push(n); zoneOfComp.push(zoneAt(x0, y0).key);
  }
  return { comp, sizes, zoneOfComp };
}
const HOMES = L.homes || [L.home];   // the starts; connectivity grows from the first, levels from all
for (const h of HOMES) if (!siteById[h]) throw new Error(`home ${h} is not a site`);
const homeSite = siteById[HOMES[0]];
const CARVE = { thorn: 1, snow: 1.5, ice: 2, glacier: 6, dune: 1, salt: 1, cenote: 8, ground: 1, gorge: 1, dry: 1, sand: 1, woods: 1, hill: 1, swamp: 1, road: 1, bridge: 1, ford: 1, forest: 2.5, river: 6, lake: 10, mountain: 8, ledge: 30, summit: 200, ocean: 80 };
// The rim a cave mouth is set in (an entrance drawn into the rock up to four squares above it): a way goes round it.
const mouthRock = (gx, gy) => {
  if (CH[I(gx, gy)] !== '▪') return false;
  for (let dy = 1; dy <= 4; dy++) for (let dx = -3; dx <= 3; dx++) { const z = zoneAt(gx + dx, gy + dy), d = z && legendOf[z.key] && legendOf[z.key][CH[I(gx + dx, gy + dy)]]; if (d && d.kind === 'stairs' && !d.edge) return true; }
  return false;
};
const carveCost = (x, y) => { const z = zoneAt(x, y); if (!z) return Infinity; const i = I(x, y); if (SEAL[i]) return Infinity; if (mouthRock(x, y)) return 1000; if (FIX[i]) return walk(x, y) && !isLegend(x, y) ? 1 : Infinity; return walk(x, y) ? 1 : (CARVE[CLS[i]] ?? 3) + (RIM[i] ? 40 : 0); };
let carved = 0, filled = 0;
// In each place, pieces cut off from its largest: a small one by water becomes water; the rest are joined to the
// largest by the cheapest way within the place. Returns how many pieces it dealt with.
function joinPlaces() {
  const { comp, sizes, zoneOfComp } = components();
  // Pieces joined across places' edges (a pair of walkable squares facing each other, not at a corner): the ones in
  // home's are reached, however far round, and stay as they are (a canyon's floor is a piece of its place of its own).
  const up = sizes.map((_, k) => k), root = (k) => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; };
  for (let i = 0; i < GW * GH; i++) {
    if (comp[i] < 0) continue; const x = i % GW, y = Math.floor(i / GW), ex = x % N, ey = y % N;
    if ((ex === 0 || ex === N - 1) && (ey === 0 || ey === N - 1)) continue;
    for (const [dx, dy] of [[1, 0], [0, 1]]) { const j = I(x + dx, y + dy); if (x + dx < GW && y + dy < GH && comp[j] >= 0 && !sameZone(x, y, x + dx, y + dy) && !isLegend(x, y) && !isLegend(x + dx, y + dy)) up[root(comp[i])] = root(comp[j]); }
  }
  const homeSq = siteAnchor[HOMES[0]].map(([x, y]) => I(x, y)).find((i) => comp[i] >= 0), homeRoot = homeSq == null ? -1 : root(comp[homeSq]);
  // Each place's main piece: its largest reached one, else its largest.
  const main = {};
  const better = (a, b) => b === undefined || (root(a) === homeRoot) > (root(b) === homeRoot) || ((root(a) === homeRoot) === (root(b) === homeRoot) && sizes[a] > sizes[b]);
  for (let id = 0; id < sizes.length; id++) { const k = zoneOfComp[id]; if (better(id, main[k])) main[k] = id; }
  const members = {};
  for (let i = 0; i < GW * GH; i++) if (comp[i] >= 0 && comp[i] !== main[zoneOfComp[comp[i]]]) (members[comp[i]] = members[comp[i]] || []).push(i);
  let dealt = 0;
  for (const [idS, sq] of Object.entries(members)) {
    const id = +idS, z = zones[zoneOfComp[id]];
    // A piece reached from home's across the places' edges stays (so a coast running along a place's edge stays where
    // the land puts it, not flooded back to the edge).
    if (root(id) === homeRoot) continue;
    dealt++;
    const byWater = sq.some((i) => [1, -1, GW, -GW].some((d) => wet(i + d)));
    if (sizes[id] < 24 && byWater && sq.every((i) => !FIX[i] && !isLegend(i % GW, Math.floor(i / GW)))) { for (const i of sq) { flood(i); filled++; } continue; }
    const inZ = (x, y) => zoneAt(x, y) === z ? carveCost(x, y) : Infinity;
    const p = search(sq.map((i) => [i % GW, Math.floor(i / GW)]), (x, y, i) => comp[i] === main[z.key], inZ);
    if (!p) { console.warn(`${z.id}: a piece of ${sizes[id]} squares can't be joined; flooded`); for (const i of sq) if (!FIX[i]) flood(i); continue; }
    layPath(p, 'ground'); carved++;
  }
  return dealt;
}
// Places reached from home's across their edges (a pair of walkable squares facing each other); one not reached gets
// the cheapest way to one that is.
function joinWorld() {
  const homeZ = zoneAt(...siteAnchor[HOMES[0]][0]), seen = new Set([homeZ.key]), q = [homeZ];
  const crosses = (z, o, dx, dy) => { for (let t = 1; t < N - 1; t++) { const x = z.c * N + (dx === 1 ? N - 1 : dx === -1 ? 0 : t), y = z.r * N + (dy === 1 ? N - 1 : dy === -1 ? 0 : t); if (walk(x, y) && walk(x + dx, y + dy) && !isLegend(x, y) && !isLegend(x + dx, y + dy)) return true; } return false; };
  while (q.length) { const z = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = zones[slotKey(z.r + dy, z.c + dx)]; if (o && !seen.has(o.key) && crosses(z, o, dx, dy)) { seen.add(o.key); q.push(o); } } }
  const lost = Object.values(zones).filter((z) => !seen.has(z.key));
  if (!lost.length) return 0;
  const z = lost[0], starts = [];
  for (let y = z.r * N; y < z.r * N + N; y++) for (let x = z.c * N; x < z.c * N + N; x++) if (walk(x, y)) starts.push([x, y]);
  if (!starts.length) { const c = [z.c * N + N / 2, z.r * N + N / 2]; starts.push(c); }
  const p = search(starts, (x, y) => { const o = zoneAt(x, y); return !!o && seen.has(o.key) && walk(x, y); }, (x, y) => { const c = carveCost(x, y); const ex = x % N, ey = y % N; return c + ((ex === 0 || ey === 0 || ex === N - 1 || ey === N - 1) && !walk(x, y) ? 2 : 0); });
  if (!p) { console.warn(`${z.id} can't be reached`); return 0; }
  layPath(p, 'ground'); carved++;
  return 1;
}
// A canyon's rock on whole 2x2 blocks, so the tall cliff fits it: a block part rock is filled where the rest is open
// land outside (the wall thickens) or a single square of floor, and opened where the rest is the canyon's floor; never
// over a road, water, a site's square or a mark. Two blocks meeting only at a corner: one of the others filled, else one
// opened. Returns how many squares changed. `openOnly` (while the map settles): only opens, so it never shuts a way the
// joins have just cut.
// The canyon's letters, whichever region the square is in (the rock runs on over a region's edge).
const CANYON3 = (() => { const R = Object.values(RG).map((r) => r.chars).find((c) => c.crag); return R ? [R.crag, R.cledge, R.csummit] : []; })();
const canyonCh = (i) => CANYON3.includes(CH[i]);
function alignCanyon(openOnly) {
  let n = 0;
  const edge = (i) => { const x = (i % GW) % N, y = Math.floor(i / GW) % N; return x === 0 || y === 0 || x === N - 1 || y === N - 1; };
  const needed = (i) => FIX[i] || (edge(i) && walkCh(CH[i])) || isLegend(i % GW, Math.floor(i / GW)) || ['road', 'ford', 'bridge', 'stream', 'river', 'lake', 'ocean', 'pool'].includes(CLS[i]);
  const fill = (q) => { const seal = q.some((i) => SEAL[i] && canyonCh(i)), crag = CANYON3[0]; for (const i of q) if (!canyonCh(i)) { CH[i] = crag; CLS[i] = 'mountain'; FLOOR[i] = 0; RIM[i] = 0; if (seal) SEAL[i] = 1; n++; } };
  const open = (q) => { for (const i of q) if (canyonCh(i) && !FIX[i]) { SEAL[i] = 0; CLS[i] = 'mountain'; clearSq(i); n++; } };
  for (let by = 0; by < GH; by += 2) for (let bx = 0; bx < GW; bx += 2) {
    if (!zoneAt(bx, by)) continue;
    const q = blockOf(I(bx, by)), rock = q.filter(canyonCh), rest = q.filter((i) => !canyonCh(i));
    if (!rock.length || !rest.length) continue;
    if (!RG[REG[q[0]]].chars.crag && !rock.length) continue;
    if (openOnly || rest.some(needed)) open(q);
    else if (rock.length >= 3 || !rest.some((i) => FLOOR[i])) fill(q);
    else open(q);
  }
  const whole = (bx, by) => zoneAt(bx, by) && blockOf(I(bx, by)).every(canyonCh);
  for (let by = 0; by + 2 < GH; by += 2) for (let bx = 0; bx + 2 < GW; bx += 2) {
    if (bx % N === N - 2 || by % N === N - 2 || !zoneAt(bx, by)) continue;
    const a = whole(bx, by), b = whole(bx + 2, by), c = whole(bx, by + 2), d = whole(bx + 2, by + 2);
    const fix = (o1, o2, r1) => {
      const f = [o1, o2].map(([x, y]) => blockOf(I(x, y))).find((q) => !q.some(needed));
      if (f && !openOnly) fill(f); else open(blockOf(I(...r1)));
    };
    if (a && d && !b && !c) fix([bx + 2, by], [bx, by + 2], [bx + 2, by + 2]);
    if (b && c && !a && !d) fix([bx, by], [bx + 2, by + 2], [bx, by + 2]);
  }
  return n;
}
applyOverlays();
alignCanyon();
fillRim();
alignCliffs();
// Each step can undo another's work (opening a block makes a corner elsewhere; a way cut leaves a piece): until still.
let settle = 0;
for (; settle < 30; settle++) {
  const n = fixDiagonals() + joinPlaces() + joinWorld() + alignCliffs() + alignCanyon(true);
  if (!n) break;
}
if (settle === 30) console.warn('the map did not settle: some corners or pieces may be left');
// The open mountains' tiers again, now their outline is settled: a ledge only two squares in from open ground, a summit
// three (cutting ways and squaring blocks leaves some tiers at the very edge, where the cliff's face belongs).
{
  const grp = (i) => CG(CH[i]) === '#' || CG(CH[i]) === '▵';
  const D = new Int16Array(GW * GH).fill(99), q = [];
  for (let i = 0; i < GW * GH; i++) if (!grp(i) && zoneAt(i % GW, Math.floor(i / GW))) { D[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % GW; for (const d of [1, -1, GW, -GW, GW + 1, GW - 1, -GW + 1, -GW - 1]) { const j = i + d; if (j < 0 || j >= GW * GH || Math.abs((j % GW) - x) > 1 || D[j] <= D[i] + 1) continue; D[j] = D[i] + 1; q.push(j); } }
  const UP = { '#': ['#', '(', '?'], '▵': ['▵', '▴', '▴'] };
  for (let i = 0; i < GW * GH; i++) if (grp(i) && !FIX[i]) { const t = UP[CG(CH[i])], k = t.indexOf(CH[i]); const want = Math.min(k, D[i] - 1); if (want < k) CH[i] = t[Math.max(0, want)]; }
  // The open mountain's tiers (`#`) in whole blocks, as the canyon's: each a slate cliff stacked on the one below
  // (tileset `ledge`, `summit`), so they share the even grid's 2x2 rule. A block wholly of the rock, three squares from
  // open ground, is a ledge; five, a summit. Anything else is the rock's first tier. Two blocks of a tier that meet only
  // at a corner: the second steps down.
  const T3 = UP['#'];
  for (let by = 0; by < GH; by += 2) for (let bx = 0; bx < GW; bx += 2) {
    const b = blockOf(I(bx, by)), mine = b.filter((i) => CG(CH[i]) === '#' && !FIX[i]);
    if (!mine.length) continue;
    if (mine.length < 4) { for (const i of mine) CH[i] = '#'; continue; }
    const m = Math.min(...b.map((i) => D[i]));
    for (const i of b) CH[i] = T3[m >= 5 ? 2 : m >= 3 ? 1 : 0];
  }
  const tierOf = (bx, by) => (zoneAt(bx, by) ? T3.indexOf(CH[I(bx, by)]) : -1);
  for (let k = 2; k >= 1; k--) for (let again = 1; again;) {
    again = 0;
    for (let by = 0; by + 2 < GH; by += 2) for (let bx = 0; bx + 2 < GW; bx += 2) {
      const a = tierOf(bx, by) >= k, b = tierOf(bx + 2, by) >= k, c = tierOf(bx, by + 2) >= k, d = tierOf(bx + 2, by + 2) >= k;
      const down = (x, y) => { const q = blockOf(I(x, y)); if (q.some((i) => FIX[i])) return; for (const i of q) CH[i] = T3[k - 1]; again = 1; };
      if (a && d && !b && !c) down(bx + 2, by + 2);
      else if (b && c && !a && !d) down(bx, by + 2);
    }
  }
}
// Open mountain the settling squared up against a canyon's rock (beside a fall) joins that rock, as before settling.
{
  let n = 0; const q = [];
  const isC = canyonCh;
  for (let i = 0; i < GW * GH; i++) if (isC(i)) q.push(i);
  while (q.length) {
    const i = q.pop(), x = i % GW;
    for (const d of [1, -1, GW, -GW, GW + 1, GW - 1, -GW + 1, -GW - 1]) {
      const j = i + d; if (j < 0 || j >= GW * GH || Math.abs((j % GW) - x) > 1 || !zoneAt(j % GW, Math.floor(j / GW)) || FIX[j]) continue;
      const R = RG[REG[j]].chars, c = { [R.mountain]: 'crag', [R.ledge]: 'cledge', [R.summit]: 'csummit' }[CH[j]];
      if (!c || !R[c]) continue;
      CH[j] = R[c]; q.push(j); n++;
    }
  }
  if (n) console.log(`${n} squares of settled mountain joined to a canyon's rock`);
  if (n) alignCanyon();
}
// The canyon's tiers by depth in whole blocks: the outer block of rock the cliff, the next in a ledge, then the heights
// (each a tall cliff stacked on the one below, so a canyon's wall rises a face a tier).
{
  const D = new Int16Array(GW * GH).fill(99), q = [];
  for (let i = 0; i < GW * GH; i++) if (!canyonCh(i)) { D[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % GW; for (const d of [1, -1, GW, -GW, GW + 1, GW - 1, -GW + 1, -GW - 1]) { const j = i + d; if (j < 0 || j >= GW * GH || Math.abs((j % GW) - x) > 1 || D[j] <= D[i] + 1) continue; D[j] = D[i] + 1; q.push(j); } }
  for (let by = 0; by < GH; by += 2) for (let bx = 0; bx < GW; bx += 2) {
    const b = blockOf(I(bx, by)); if (!b.every(canyonCh) || b.some((i) => FIX[i])) continue;
    const m = Math.min(...b.map((i) => D[i]));
    const ch = CANYON3[m >= 5 ? 2 : m >= 3 ? 1 : 0];
    for (const i of b) CH[i] = ch;
  }
  // Two blocks of a tier that meet only at a corner (the others lower): the second steps down a tier.
  const tier = (bx, by) => (zoneAt(bx, by) ? CANYON3.indexOf(CH[I(bx, by)]) : -1);
  for (let k = 2; k >= 1; k--) for (let again = 1; again;) {
    again = 0;
    for (let by = 0; by + 2 < GH; by += 2) for (let bx = 0; bx + 2 < GW; bx += 2) {
      const a = tier(bx, by) >= k, b = tier(bx + 2, by) >= k, c = tier(bx, by + 2) >= k, d = tier(bx + 2, by + 2) >= k;
      const down = (x, y) => { const q = blockOf(I(x, y)); if (q.some((i) => FIX[i])) return; for (const i of q) CH[i] = CANYON3[k - 1]; again = 1; };
      if (a && d && !b && !c) down(bx + 2, by + 2);
      else if (b && c && !a && !d) down(bx, by + 2);
    }
  }
}

// A bridge the settling left with no water beside it (banks made of the water it crossed) is road again: no deck over
// dry land between two ponds (the user, 2026-12-15).
{
  const WATERY = new Set(['river', 'lake', 'ocean', 'stream', 'shoal', 'pool']);
  const wetAt = (j) => WATERY.has(CLS[j]) || wetCh(CH[j]);
  let n = 0;
  for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
    const i = I(gx, gy);
    if (CLS[i] !== 'bridge' || FIX[i]) continue;
    if (NEAR4.some(([dx, dy]) => wetAt(I(gx + dx, gy + dy)))) continue;
    CH[i] = chOf(i, 'road'); CLS[i] = 'road'; n++;
  }
  if (n) console.log(`${n} dry bridges made road`);
}

// ---- Looks: a place's light and colours by the region most of it is ----------------------------------------------------
for (const z of Object.values(zones)) {
  const v = {};
  for (let y = z.r * N; y < z.r * N + N; y++) for (let x = z.c * N; x < z.c * N + N; x++) if (walk(x, y)) v[REG[I(x, y)]] = (v[REG[I(x, y)]] || 0) + 1;
  z.reg = (Object.entries(v).sort((a, b) => b[1] - a[1])[0] || ['G'])[0];
}

// ---- What the cliff sets still cannot draw (should be nothing) -----------------------------------------------------------
const TS = Tm.tileset(L.tileset);
// A `block` rule's cliff squares that later passes broke out of their whole 2x2 block (a prop, a cut way): the rest
// of that block goes back to what it was, since a cliff set has no tile for a part block.
for (const [i, [c0, h0, set]] of BLOCKPREV) {
  if (CLS[i] !== set) continue;
  const bx = (i % GW) & ~1, by = Math.floor(i / GW) & ~1;
  if ([I(bx, by), I(bx + 1, by), I(bx, by + 1), I(bx + 1, by + 1)].every((j) => CLS[j] === set && CH[j] === CH[i])) continue;
  CLS[i] = c0; CH[i] = h0;
}
function zoneScene(z) {
  const zx0 = z.c * N, zy0 = z.r * N, lg = legendOf[z.key] || {};
  return { w: N, h: N, misfits: true, cell: (x, y) => {
    if (x < 0 || y < 0 || x >= N || y >= N) return { kind: 'rock', ch: ' ' };
    const ch = CH[I(zx0 + x, zy0 + y)];
    if (ch === '#') return { kind: 'wall', ch, ground: G.Explore.groundOf('#') };
    const def = lg[ch];
    if (def) return { kind: def.kind, ch, def, ground: def.on ? G.Explore.groundOf(def.on) : null };
    const gr = G.Explore.groundOf(ch);
    if (gr && gr.wall) return { kind: 'wall', ch, ground: gr };
    return { kind: gr && gr.walk === false ? 'water' : 'floor', ch, ground: gr };
  } };
}
const misfits = {};
for (const z of Object.values(zones)) { const m = Tm.planTiles(zoneScene(z), TS, 0, 0, N - 1, N - 1).misfit || []; if (m.length) misfits[z.id] = m; }
const misfitLeft = Object.values(misfits).reduce((t, m) => t + m.length, 0);
if (process.env.MISFITS) console.log(JSON.stringify(misfits));

const POOL = [...'ŧɨƥǥǿʀƙϻƨçαβδεζηθικλμνξπρστυφχψωϐϑϒϕϖϗϙϛϝϟϡϣϥϧϩϫϭϯбгджзийклмнптфцчшщъыьэюяђѓєѕіїјљњћќўџѡѣѥѧѩѫѭѯѱѳѵѷѹѻѽѿ'];
// ---- Herds: grazing beasts on the open ground of a region (the layout's `herds` for it) -------------------------------
// About `per` herds a place where the whole place is open ground of the region (fewer as less of it is), each at least
// `gap` squares from the next and `clear` from a road or a site, on a square whose eight neighbours are open. Each is a
// monster square with its own encounter; docile beasts (monsters.yaml `docile`) stand until attacked.
{
  const nearFix = (gx, gy, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const j = I(gx + dx, gy + dy); if (FIX[j] || CLS[j] === 'road' || CLS[j] === 'bridge' || CLS[j] === 'ford') return true; } return false; };
  for (const z of Object.values(zones)) {
    const zx0 = z.c * N, zy0 = z.r * N, byReg = {};
    for (let y = 3; y < N - 3; y++) for (let x = 3; x < N - 3; x++) {
      const gx = zx0 + x, gy = zy0 + y, i = I(gx, gy), H = RG[REG[i]].herds;
      if (!H || !['ground', 'dry'].includes(CLS[i]) || FIX[i]) continue;
      let open = true; for (let dy = -1; dy <= 1 && open; dy++) for (let dx = -1; dx <= 1; dx++) if (!walkCh(CH[I(gx + dx, gy + dy)])) { open = false; break; }
      if (open && !nearFix(gx, gy, H.clear || 3)) (byReg[REG[i]] = byReg[REG[i]] || []).push([gx, gy]);
    }
    let k = 0;
    for (const [reg, cand] of Object.entries(byReg)) {
      const H = RG[reg].herds, want = H.per * cand.length / (N * N), n = Math.floor(want) + (hash(z.r, z.c, 401) < want % 1 ? 1 : 0);
      cand.sort((a, b) => hash(a[0], a[1], 403) - hash(b[0], b[1], 403));
      const placed = [];
      for (const [gx, gy] of cand) {
        if (placed.length >= n) break;
        if (placed.some(([px, py]) => Math.max(Math.abs(px - gx), Math.abs(py - gy)) < (H.gap || 8))) continue;
        const tot = H.list.reduce((a, e) => a + (e.w || 1), 0); let r = hash(gx, gy, 405) * tot, pick = H.list[0];
        for (const e of H.list) { r -= e.w || 1; if (r < 0) { pick = e; break; } }
        const id = 'herd' + (++k), lg = (legendOf[z.key] = legendOf[z.key] || {}), i = I(gx, gy);
        const ch = POOL.find((x) => !lg[x]); if (!ch) break;
        lg[ch] = { kind: 'monster', encounter: id, label: pick.label, on: CH[i] };
        z.encounters = Object.assign(z.encounters || {}, { [id]: { foes: pick.foes, text: pick.text } });
        CH[i] = ch; FIX[i] = 1; placed.push([gx, gy]);
      }
    }
  }
}

const FIXPRE = FIX.slice();   // what is stamped (sites, roads, herds) before the props: the standing foes keep clear of it
// ---- Scattered props: trees, bushes, rocks, reeds ---------------------------------------------------------------------------
// By the square's region and class (the layout's `scatter`); `shore` for squares beside a lake or a river, `edge` for
// a square of one region within three of another's (the jungle's ferns out onto the grass). A solid prop only where
// enough of its neighbours are open and none is laid (see below).
const propsUsed = {};
const nearOther = (gx, gy) => { const r = REG[I(gx, gy)]; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = gx + dx, y = gy + dy; if (zoneAt(x, y) && walkCh(CH[I(x, y)]) && REG[I(x, y)] !== r && CLS[I(x, y)] !== 'road') return REG[I(x, y)]; } return null; };
// Door decals (`blend_*` sprites, docs/world/EQ-DUNGEONS.md): painted 3 squares wide, 1.5 above the door to half below;
// no scatter on them (ISSUES F-EQ2: a fallen column across Omomi's pavilion).
const DECAL = new Uint8Array(GW * GH);
for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
  const z = zoneAt(gx, gy), d = z && legendOf[z.key] && legendOf[z.key][CH[I(gx, gy)]];
  if (!d || !/^blend_/.test(d.sprite || '')) continue;
  for (let dy = -2; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = gx + dx, y = gy + dy; if (x >= 0 && y >= 0 && x < GW && y < GH) DECAL[I(x, y)] = 1; }
}
for (let i = 0; i < GW * GH; i++) if (DECAL[i] && isLegend(i % GW, Math.floor(i / GW))) {
  const gx = i % GW, gy = Math.floor(i / GW), z = zoneAt(gx, gy), d = legendOf[z.key][CH[i]];
  if (d.kind === 'prop') console.warn(`${z.id} ${gx - z.c * N},${gy - z.r * N}: prop ${d.sprite} on a door decal`);
}
const byWaterSq = (gx, gy) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => ['lake', 'river', 'stream'].includes(CLS[I(gx + dx, gy + dy)]));
for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
  const z = zoneAt(gx, gy), i = I(gx, gy); if (!z || FIX[i] || DECAL[i]) continue;
  const ex = gx % N, ey = gy % N; if (ex < 1 || ey < 1 || ex > N - 2 || ey > N - 2) continue;
  const c = CH[i], cl = CLS[i], reg = REG[i], zsc = ZONEID[i] >= 0 ? BANDS[ZONEID[i]].scatter : null;
  const psc = PLANT[i] >= 0 ? PLAN.types[PTYPES[PLANT[i]]].scatter : null;
  const sc = Object.assign({}, RG[reg].scatter, zsc || {}, psc || {});
  // `coast`: rocks in the sea or a lake one square off the land (ART-IMPROVEMENT.md B4), nothing stamped round them.
  if ((cl === 'ocean' || cl === 'lake') && sc.coast && !FROST[i]) {
    const land = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => walkCh(CH[I(gx + dx, gy + dy)]) && !['stream', 'ford', 'bridge'].includes(CLS[I(gx + dx, gy + dy)]));
    let clear = true;
    for (let dy = -1; dy <= 1 && clear; dy++) for (let dx = -1; dx <= 1; dx++) if (FIX[I(gx + dx, gy + dy)] || isLegend(gx + dx, gy + dy)) { clear = false; break; }
    if (!land || !clear) continue;
    const r = hash(gx, gy, 91);
    let acc = 0;
    for (const [p, w] of Object.entries(sc.coast)) {
      acc += w; if (r >= acc) continue;
      const def = L.props[p]; if (!def) throw new Error(`scatter: no prop ${p}`);
      const lg = (legendOf[z.key] = legendOf[z.key] || {}), used = (propsUsed[z.key] = propsUsed[z.key] || {}), key = p + '|' + c;
      if (!used[key]) {
        const ch = POOL.find((x) => !lg[x]); if (!ch) { console.warn(`${z.id}: out of prop letters`); break; }
        used[key] = ch; lg[ch] = Object.assign({ kind: 'prop', scatter: true }, def, { on: c });
      }
      CH[i] = used[key]; FIX[i] = 2;
      break;
    }
    continue;
  }
  if (['road', 'bridge', 'ford'].includes(cl) || !walkCh(c)) continue;
  const tables = [];
  if (sc[cl]) tables.push(sc[cl]);
  if (sc.shore && byWaterSq(gx, gy)) tables.push(sc.shore);
  if (cl === 'cenote') continue;               // a rim stands bare
  const other = sc.edge && !FROST[i] && !['shoal', 'stream', 'pool'].includes(cl) && nearOther(gx, gy);   // no trees of another region above the Frost Line; no land plants in the water
  if (other && sc.edge[other]) tables.push(sc.edge[other]);
  if (!tables.length) continue;
  // A solid prop: nothing stamped or laid beside it (so trees stand a square apart), five of its eight neighbours open,
  // and the open squares round it still one piece without it (it shuts no way). It may stand beside a canopy or a
  // cliff, so a wood's trees run up to the forest's edge.
  let open = true, nWalk = 0;
  for (let dy = -1; dy <= 1 && open; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const j = I(gx + dx, gy + dy); if (FIX[j] || isLegend(gx + dx, gy + dy)) { open = false; break; } if (walkCh(CH[j])) nWalk++; }
  // Nor right below a canopy or a cliff: the tree would stand in front of its face, hiding it.
  if (open) open = nWalk >= 5 && [-1, 0, 1].every((dx) => walkCh(CH[I(gx + dx, gy - 1)])) && locallyOne(gx, gy);
  // Groves (the user, 2026-12-15: trees stood in even grids that walled paths): a solid prop's chance is scaled by a
  // smooth noise, so trees and rocks gather in groves and outcrop fields with open glades between (none where it is
  // low); in a wood (`woods`) the scale only thins and thickens. Walk-through plants keep their even rate.
  const g01 = Math.min(1, Math.max(0, (fbm(gx / 7, gy / 7, 401, 2) - 0.38) / 0.24));
  const grove = cl === 'woods' ? 0.4 + 0.8 * g01 : 2 * g01 ** 1.5;
  for (const [t, table] of tables.entries()) {
    const r = hash(gx, gy, 77 + t * 13);
    let acc = 0, placed = false;
    for (const [p, w] of Object.entries(table)) {
      const def = L.props[p]; if (!def) throw new Error(`scatter: no prop ${p}`);
      acc += def.solid !== false ? w * grove : w; if (r >= acc) continue;
      if (def.solid !== false && !open) break;
      // A letter for each prop on each ground it stands on (a legend entry has one ground under it).
      const lg = (legendOf[z.key] = legendOf[z.key] || {}), used = (propsUsed[z.key] = propsUsed[z.key] || {}), key = p + '|' + c;
      if (!used[key]) {
        const ch = POOL.find((x) => !lg[x]); if (!ch) { console.warn(`${z.id}: out of prop letters`); break; }
        used[key] = ch;
        lg[ch] = Object.assign({ kind: 'prop', scatter: true }, def); if (c !== '.') lg[ch].on = c;
      }
      CH[i] = used[key]; FIX[i] = 2; placed = true;
      break;
    }
    if (placed) break;
  }
}

// ---- Ways across: every pair of walkable squares facing each other over a shared edge ---------------------------------
// Each side's squares take a letter by the ground they are on (a legend entry has one ground); each arrives on the
// letter facing it (Explore.enter puts you on the square across from where you left). A step off the edge from one
// crosses (`edge: true`).
const EXIT = { N: [...'NŇṄṆŊṈṊÑŃŅ'], S: [...'SŠṠȘŚṢṤŞŜŶ'], E: [...'EĒĖĘĚẸẺÈÉÊË'], W: [...'WŴẀẂẄẈẆÙÚÛÜ'] };   // 10-11 grounds a side (the zones' new grounds)
const zoneOf = (r, c) => zones[slotKey(r, c)];
const exitsOf = {};
// An edge square's ground letter (a prop or legend square stands on its `on`).
const groundAt = (i) => { const z = zoneAt(i % GW, Math.floor(i / GW)), d = legendOf[z.key] && legendOf[z.key][CH[i]]; return d ? (d.on || '.') : CH[i]; };
for (const z of Object.values(zones)) for (const [d, dx, dy] of [['E', 1, 0], ['S', 0, 1]]) {
  const o = zoneOf(z.r + dy, z.c + dx); if (!o || z.kept || o.kept) continue;
  const pairs = [];
  for (let t = 1; t < N - 1; t++) {   // not the corners: each belongs to two edges (Explore.wayOff crosses there)
    const gx = z.c * N + (dx ? N - 1 : t), gy = z.r * N + (dy ? N - 1 : t), ox = gx + dx, oy = gy + dy;
    if (walk(gx, gy) && walk(ox, oy) && !isLegend(gx, gy) && !isLegend(ox, oy)) pairs.push([I(gx, gy), I(ox, oy)]);
  }
  const sides = [[z, o, d, 0], [o, z, OPP[d], 1]];
  const letters = [{}, {}];
  for (const [me, them, dd, k] of sides) for (const pr of pairs) { const on = groundAt(pr[k]); if (!(on in letters[k])) letters[k][on] = EXIT[dd][Object.keys(letters[k]).length] || null; }
  for (const pr of pairs) if (!letters[0][groundAt(pr[0])] || !letters[1][groundAt(pr[1])]) { pr.skip = true; }
  for (const [me, them, dd, k] of sides) {
    const lg = (legendOf[me.key] = legendOf[me.key] || {});
    for (const pr of pairs) {
      if (pr.skip) continue;
      const on = groundAt(pr[k]), ch = letters[k][on], facing = letters[1 - k][groundAt(pr[1 - k])];
      if (lg[ch] && lg[ch].kind !== 'stairs') throw new Error(`${me.id}: exit letter ${ch} is taken`);
      if (!lg[ch]) lg[ch] = { kind: 'stairs', to: them.id, at: facing, edge: true, sprite: 'none', label: `${DIRN[dd]}, to ${them.over.name || '{{name:' + them.key + '}}'}`, on: on === '.' ? undefined : on };
      pr['ch' + k] = ch;
    }
  }
  for (const pr of pairs) if (!pr.skip) { CH[pr[0]] = pr.ch0; CH[pr[1]] = pr.ch1; (exitsOf[z.key] = exitsOf[z.key] || []).push(pr.ch0); (exitsOf[o.key] = exitsOf[o.key] || []).push(pr.ch1); }
}
checkKept();
// A person, beast or sign standing where a wood's trees or a cliff were stands on the open ground beside it: its square is
// drawn as that ground, not as a lone square of the cliff.
for (let i = 0; i < GW * GH; i++) {
  const x = i % GW, y = Math.floor(i / GW); if (!zoneAt(x, y) || !isLegend(x, y)) continue;
  const lg = legendOf[zoneAt(x, y).key], d = lg[CH[i]], g = d.on && groundOf(d.on); if (!g || !g.wall || ['prop', 'enter', 'stairs'].includes(d.kind)) continue;
  const cnt = {}; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = I(x + dx, y + dy); if (zoneAt(x + dx, y + dy) === zoneAt(x, y) && !isLegend(x + dx, y + dy) && walkCh(CH[j])) cnt[CH[j]] = (cnt[CH[j]] || 0) + 1; }
  const best = Object.entries(cnt).sort((u, v) => v[1] - u[1])[0]; if (best) lg[CH[i]] = { ...d, on: best[0] };
}
// Nor does half a block of wood stand round one (the wood sets draw whole 2x2 blocks): its trees go.
for (let i = 0; i < GW * GH; i++) {
  if (!['}', ']', '⍋'].includes(CH[i])) continue;
  const q = blockOf(i), at = q.find((j) => isLegend(j % GW, Math.floor(j / GW))); if (at == null) continue;
  const d = legendOf[zoneAt(at % GW, Math.floor(at / GW)).key][CH[at]]; if (!['look', 'read', 'npc', 'monster'].includes(d.kind)) continue;
  const wood = CH[i]; for (const j of q) if (CH[j] === wood) { CH[j] = wood === '⍋' ? '❄' : groundCh(j); CLS[j] = 'ground'; }
}

// ---- Names, levels, blurbs ---------------------------------------------------------------------------------------------
{ const starts = HOMES.map((h) => zoneAt(...siteById[h].g)), dist = {}, q = [];   // multi-source: places to the nearest start
  for (const z of starts) if (!(z.key in dist)) { dist[z.key] = 0; q.push(z); }
  while (q.length) { const z = q.shift(); for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = zoneOf(z.r + dr, z.c + dc); if (o && !(o.key in dist) && (exitsOf[z.key] || []).length) { dist[o.key] = dist[z.key] + 1; q.push(o); } } }
  for (const z of Object.values(zones)) { z.dist = dist[z.key] ?? 99; z.level = Math.min(L.level.max, L.level.base + Math.round((z.dist === 99 ? 12 : z.dist) * L.level.per)); }
}
// Door pockets: a site's `level:` holds within `pocket.r` squares of it and blends to the place's by `pocket.fade`. A
// place gets the pockets whose reach touches it (a stamp may cross an edge); `at` is local to the place.
{ const pk = L.level.pocket || { r: 12, fade: 24 };
  for (const s of sites) {
    if (s.level == null) continue;
    for (const z of Object.values(zones)) {
      const dx = Math.max(z.c * N - s.g[0], 0, s.g[0] - (z.c * N + N - 1)), dy = Math.max(z.r * N - s.g[1], 0, s.g[1] - (z.r * N + N - 1));
      if (Math.hypot(dx, dy) >= pk.fade) continue;
      (z.pockets = z.pockets || []).push({ at: [s.g[0] - z.c * N, s.g[1] - z.r * N], level: s.level, r: pk.r, fade: pk.fade });
    }
  }
}

// Site names: a stamped site's footprint, local to each place it touches, named by the layout's `name:` or its town
// record; the explore screen names the site the party stands in.
for (const s of sites) {
  if (!s.origin || !s.size) continue;
  const rec = (s.town && s.town.record) || s.planTown, name = s.name || (rec ? townRecord(rec).name : null);
  if (!name) continue;
  const [x0, y0] = s.origin, [w, h] = s.size;
  for (const z of Object.values(zones)) {
    if (x0 + w <= z.c * N || x0 >= z.c * N + N || y0 + h <= z.r * N || y0 >= z.r * N + N) continue;
    (z.sites = z.sites || []).push({ name, box: [x0 - z.c * N, y0 - z.r * N, w, h] });
  }
}

// ---- Wanderers and standing foes: by region and level (the layout's `wander`, `standing`) --------------------------------
// A band (else the biome region) has `wander`: weighted groups, each with `levels: [lo, hi]` (the open-land levels it fits:
// OVERWORLD §6, tier I 1-3, II 4-5, III 6-7, IV 8-10; a `template` foe is made at the level met). Each place gets the list of
// the band most of it lies in, cut to the groups that fit its level or a door pocket's (explore.js wanderingFor cuts again
// to the square's level). `standing` ({per, gap, clear}) lays groups of the same list on open ground, each at least `gap`
// from the next and `clear` from a road or a site, at the level of its square, a monster square with its own encounter.
const standCount = {};
{
  const areaOf = (i) => { const b = BANDS[BANDID[i]]; return b && b.wander ? b : RG[REG[i]]; };
  const areaName = (A) => A.id || ('biome ' + Object.keys(RG).find((k) => RG[k] === A));
  const nearFix = (gx, gy, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const j = I(gx + dx, gy + dy); if (FIXPRE[j] || CLS[j] === 'road' || CLS[j] === 'bridge' || CLS[j] === 'ford') return true; } return false; };
  const fits = (e, lv) => !e.levels || (lv >= e.levels[0] && lv <= e.levels[1]);
  const made = (e, lv) => G.Explore.scaleFoes(e.foes.map((f) => f.template && f.level == null ? { ...f, level: lv } : f), lv);
  for (const z of Object.values(zones)) {
    if (z.kept) continue;
    const zx0 = z.c * N, zy0 = z.r * N, votes = new Map();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = areaOf(I(zx0 + x, zy0 + y)); votes.set(a, (votes.get(a) || 0) + 1); }
    const main = [...votes.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const lvls = [z.level, ...(z.pockets || []).map((k) => k.level)];
    if (main.wander) z.wandering = (z.wandering || []).concat(main.wander.filter((e) => lvls.some((lv) => fits(e, lv))).map((e) => ({ w: e.w, levels: e.levels, foes: e.foes, text: e.text })));
    const byArea = new Map();
    for (let y = 3; y < N - 3; y++) for (let x = 3; x < N - 3; x++) {
      const gx = zx0 + x, gy = zy0 + y, i = I(gx, gy), A = areaOf(i);
      if (!A.standing || !['ground', 'dry', 'woods', 'thorn'].includes(CLS[i]) || FIXPRE[i] || isLegend(gx, gy)) continue;
      let open = true; for (let dy = -1; dy <= 1 && open; dy++) for (let dx = -1; dx <= 1; dx++) if (!walkCh(CH[I(gx + dx, gy + dy)]) || isLegend(gx + dx, gy + dy)) { open = false; break; }
      if (open && !nearFix(gx, gy, A.standing.clear || 5)) { if (!byArea.has(A)) byArea.set(A, []); byArea.get(A).push([gx, gy]); }
    }
    let k = 0;
    if (process.env.DBG) console.log(z.id, z.level, [...byArea.entries()].map(([A, c]) => areaName(A) + ':' + c.length).join(' '));
    for (const [A, cand] of byArea) {
      const S = A.standing, want = S.per * cand.length / (N * N), n = Math.floor(want) + (hash(z.r, z.c, 411) < want % 1 ? 1 : 0), placed = [];
      cand.sort((a, b) => hash(a[0], a[1], 413) - hash(b[0], b[1], 413));
      for (const [gx, gy] of cand) {
        if (placed.length >= n) break;
        if (placed.some(([px, py]) => Math.max(Math.abs(px - gx), Math.abs(py - gy)) < (S.gap || 10))) continue;
        const lv = G.Explore.levelAt({ level: z.level, pockets: z.pockets }, gx - zx0, gy - zy0), list = A.wander.filter((e) => fits(e, lv));
        if (!list.length) continue;
        const tot = list.reduce((a, e) => a + (e.w || 1), 0); let r = hash(gx, gy, 415) * tot, pick = list[0];
        for (const e of list) { r -= e.w || 1; if (r < 0) { pick = e; break; } }
        const id = 'stand' + (++k), lg = (legendOf[z.key] = legendOf[z.key] || {}), i = I(gx, gy);
        const ch = POOL.find((x) => !lg[x]); if (!ch) break;
        lg[ch] = { kind: 'monster', encounter: id, label: pick.label || 'A band', on: CH[i] };
        z.encounters = Object.assign(z.encounters || {}, { [id]: { foes: made(pick, lv), text: pick.text } });
        CH[i] = ch; FIX[i] = 1; placed.push([gx, gy]);
        standCount[areaName(A)] = (standCount[areaName(A)] || 0) + 1;
      }
    }
  }
  console.log('standing foes: ' + Object.entries(standCount).map(([k, v]) => `${k} ${v}`).join(', '));
}
const biomeWord = { G: 'grassland', F: 'forest', J: 'jungle', D: 'desert' };
for (const z of Object.values(zones)) {
  const share = Object.entries(z.biomes).sort((a, b) => b[1] - a[1]).map(([b, n]) => `${biomeWord[b] || b} ${Math.round(100 * n / Math.max(1, z.land))}%`).join(', ');
  z.name = z.over.name || null;
  z.blurb = z.over.blurb || `${biomeWord[z.dom] ? biomeWord[z.dom][0].toUpperCase() + biomeWord[z.dom].slice(1) : 'Land'}: ${share} of it, by the world map. Not yet crafted.`;
}
// A place the layout leaves unnamed is named by its land and the nearest named one ("Jungle west of Zhomelonga"), and
// listed in the gap report: every place should have a name of its own.
const unnamed = [];
{
  const named = Object.values(zones).filter((z) => z.name), taken = {};
  const cap = (w) => w[0].toUpperCase() + w.slice(1);
  for (const z of Object.values(zones).filter((q) => !q.name).sort((a, b) => a.r - b.r || a.c - b.c)) {
    const a = named.slice().sort((p, q) => Math.hypot(p.r - z.r, p.c - z.c) - Math.hypot(q.r - z.r, q.c - z.c))[0];
    const dr = z.r - a.r, dc = z.c - a.c, ns = Math.abs(dr) * 2 > Math.abs(dc) ? (dr < 0 ? 'north' : 'south') : '', ew = Math.abs(dc) * 2 > Math.abs(dr) ? (dc < 0 ? 'west' : 'east') : '';
    let n = `${cap(biomeWord[z.dom] || 'land')} ${Math.max(Math.abs(dr), Math.abs(dc)) >= 2 ? 'far ' : ''}${ns}${ew} of ${a.name.replace(/^The /, 'the ')}`;
    taken[n] = (taken[n] || 0) + 1; if (taken[n] > 1) n += ` (${taken[n]})`;
    z.name = n; unnamed.push(z.id);
  }
}
for (const z of Object.values(zones)) for (const d of Object.values(legendOf[z.key] || {})) if (d.label && d.label.includes('{{name:')) d.label = d.label.replace(/\{\{name:([0-9,]+)\}\}/, (_, k) => zones[k].name);

// ---- Census: the open ground that is neither its plan type's fill nor its patch (ART-PLAN.md §3) -------------------------
if (PLAN && argv.includes('--census')) {
  const n = {}, eg = {}, tot = {};
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const i = I(gx, gy), t = PLANT[i], z = zoneAt(gx, gy); if (t < 0 || !z) continue;
    const T = PLAN.types[PTYPES[t]], lg = (legendOf[z.key] || {})[CH[i]], ch = lg ? lg.on || '.' : CH[i], G1 = GROUND[ch];
    if (!G1 || G1.wall || G1.walk === false || WATER.has(CLS[i]) || ['road', 'bridge', 'ford'].includes(CLS[i])) continue;
    tot[PTYPES[t]] = (tot[PTYPES[t]] || 0) + 1;
    if (ch === T.fill[1] || (T.patch && ch === T.patch[1]) || ch === T.hill) continue;
    const k = `${PTYPES[t]} ${ch} ${G1.name} (${CLS[i]}${OWNER[i] ? ', site' : FIX[i] ? ', set' : ''}${PLAIN[i] ? ', margin' : ''})`;
    n[k] = (n[k] || 0) + 1; (eg[k] = eg[k] || []).push(`${z.id}:${gx % N},${gy % N}`);
  }
  const own = {}; for (let i = 0; i < GW * GH; i++) { const T = OWNER[i] && planOf(i), z = T && zoneAt(i % GW, Math.floor(i / GW)); if (!z) continue; const lg = (legendOf[z.key] || {})[CH[i]], ch = lg ? lg.on || '.' : CH[i]; if (ch === ',' && T.fill[1] !== ',') own[OWNER[i]] = (own[OWNER[i]] || 0) + 1; }
  console.log('census: grass laid by a site off the grassland: ' + Object.entries(own).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  const all = Object.values(n).reduce((a, b) => a + b, 0), of = Object.values(tot).reduce((a, b) => a + b, 0);
  console.log(`census: ${all} of ${of} open squares off their type's fill and patch (${Math.round(100 * all / of)}%)`);
  for (const [k, v] of Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 70)) console.log(`  ${String(v).padStart(6)}  ${k}  ${eg[k][0]} ${eg[k][eg[k].length >> 1]}`);
}

// ---- Write ----------------------------------------------------------------------------------------------------------------
const q = (s) => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
const bare = (s) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) && !['true', 'false', 'null', 'yes', 'no', 'on', 'off', 'y', 'n'].includes(s.toLowerCase());
function flow(v) {
  if (v === null || v === undefined) return '~';
  if (Array.isArray(v)) return '[' + v.map(flow).join(', ') + ']';
  if (typeof v === 'object') return '{' + Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => `${bare(k) ? k : q(k)}: ${flow(x)}`).join(', ') + '}';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return bare(v) ? v : q(v);
}
const out = ['# Generated by tools/worldgen.js from ' + path.relative(repo, layoutPath) + '. The outdoor places of the open world: one a',
  '# slot of the layout\'s grid. Regenerating overwrites this file: edit the layout, or edit a map here and keep it.', ''];
const order = Object.values(zones).sort((a, b) => a.r - b.r || a.c - b.c);
// `.` is plain floor, not a ground letter: a legend entry or look without a ground stands on the floor.
const noFloor = (d) => { if (d.on !== '.') return d; const e = Object.assign({}, d); delete e.on; return e; };
for (const z of order) {
  const zx0 = z.c * N, zy0 = z.r * N;
  out.push(`${z.id}:`, `  name: ${q(z.name)}`, ...NAMING.filter((f) => z.over[f] != null).map((f) => `  ${f}: ${q(z.over[f])}`), '  kind: dungeon', '  open: true', `  world: [${z.r}, ${z.c}]`, `  blurb: ${q(z.blurb)}`, `  level: ${z.level}`,
    `  look: ${flow(z.kept && z.kept.look ? z.kept.look : Object.assign({}, RG[z.reg].look, { tileset: L.tileset }))}`, '  map:');
  for (let y = 0; y < N; y++) { let row = ''; for (let x = 0; x < N; x++) row += CH[I(zx0 + x, zy0 + y)]; out.push(`    - ${q(row)}`); }
  out.push('  legend:');
  const lg = legendOf[z.key] || {};
  const onMap = new Set(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) onMap.add(CH[I(zx0 + x, zy0 + y)]);
  for (const [k, d] of Object.entries(lg)) if (onMap.has(k)) out.push(`    ${q(k)}: ${flow(noFloor(d))}`);
  if (z.pockets) out.push(`  pockets: ${flow(z.pockets)}`);
  if (z.sites) out.push(`  sites: ${flow(z.sites)}`);
  out.push('  encounters:' + (z.encounters && Object.keys(z.encounters).length ? '' : ' {}'));
  for (const [k, e] of Object.entries(z.encounters || {})) out.push(`    ${k}: ${flow(e)}`);
  if (z.wandering) { out.push('  wandering:'); for (const w of z.wandering) out.push(`    - ${flow(w)}`); }
  out.push('');
}
for (const [id, at] of Object.entries(townStubs)) out.push(`${id}: {at: ${flow(at)}}`, '');   // a town laid into the land: where its gate is
fs.writeFileSync(outPath, out.join('\n'));

// ---- The gap report ---------------------------------------------------------------------------------------------------------
const regCount = {};
for (const z of order) regCount[z.reg] = (regCount[z.reg] || 0) + 1;
const regName = { G: 'grassland or forest', J: 'jungle', D: 'desert', H: 'highland' };
const gaps = ['# Gaps in the open world\'s art (generated by tools/worldgen.js; ' + new Date().toISOString().slice(0, 10) + ')', '',
  `${order.length} places from ${path.relative(repo, layoutPath)}, all on the \`${L.tileset}\` tileset: ` + Object.entries(regCount).map(([r, n]) => `${n} mostly ${regName[r] || r}`).join(', ') + '.', ''];
if (unnamed.length) gaps.push('## Places with no name of their own', '', unnamed.join(', '), '');
const spriteMiss = {};
for (const z of order) for (const d of Object.values(legendOf[z.key] || {})) { const s = typeof d.sprite === 'string' ? d.sprite : null; if (s && s !== 'none' && d.kind !== 'npc' && !(TS.props || {})[s]) (spriteMiss[s] = spriteMiss[s] || []).push(z.id); }
if (Object.keys(spriteMiss).length) gaps.push('## Sprites the tileset has no picture for (drawn as a stone block)', '', ...Object.entries(spriteMiss).map(([k, v]) => `- ${k}: ${v.join(', ')}`), '');
if (L.gaps) gaps.push('## Known kludges (from the layout\'s `gaps`)', '', ...L.gaps.map((g) => `- ${g}`), '');
fs.writeFileSync(path.join(path.dirname(layoutPath), path.basename(layoutPath).replace(/-layout\.yaml$/, '') + '-gaps.md'), gaps.join('\n'));

// ---- Preview: the world as one picture, and the data for the map page ------------------------------------------------------
// Preview colours: a ground letter's colour; the floor (`.`, the road) brown; a legend entry its ground's, a door red, a
// fight orange, a tree dark green.
const groundColour = (ch) => ch === '.' ? '#9a6a44' : (GROUND[ch] && GROUND[ch].color) || '#ff00ff';
const colour = (ch, z) => {
  const lg = z && legendOf[z.key] && legendOf[z.key][ch];
  if (lg) {
    if (lg.kind === 'stairs' && !lg.edge) return '#ff3030';
    if (['monster', 'chest', 'trap', 'read', 'look', 'event', 'act', 'npc'].includes(lg.kind)) return '#ff9020';
    if (lg.kind === 'prop' && lg.solid !== false && lg.sprite !== 'none') return '#1a3a18';
    return groundColour(lg.on || '.');
  }
  if (ch === '#') return '#6a6a6a';
  return groundColour(ch);
};
const pv = opt('--preview');
if (pv) {
  const buf = Buffer.alloc(GW * GH * 3);
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const z = zoneAt(gx, gy); let hex = z ? colour(CH[I(gx, gy)], z) : '#1a2a40';
    if (z && (gx % N === 0 || gy % N === 0) && argv.includes('--grid')) hex = '#000000';
    const v = parseInt(hex.slice(1), 16), i = (gy * GW + gx) * 3; buf[i] = v >> 16; buf[i + 1] = (v >> 8) & 255; buf[i + 2] = v & 255;
  }
  fs.writeFileSync(pv, Buffer.concat([Buffer.from(`P6\n${GW} ${GH}\n255\n`), buf]));
}
const js = opt('--json');
if (js) {
  const palette = {}; const zonesOut = {};
  for (const z of order) { const zx0 = z.c * N, zy0 = z.r * N, rowsOut = []; for (let y = 0; y < N; y++) { let row = ''; for (let x = 0; x < N; x++) { const ch = CH[I(zx0 + x, zy0 + y)]; palette[z.key + ch] = palette[z.key + ch] || colour(ch, z); row += ch; } rowsOut.push(row); }
    const lg = {}; for (const [k, d] of Object.entries(legendOf[z.key] || {})) if (rowsOut.some((r) => r.includes(k))) lg[k] = [d.kind, d.label || d.sprite || ''];
    zonesOut[z.id] = { r: z.r, c: z.c, name: z.name, native: z.over.native, short: z.over.short, means: z.over.means, level: z.level, region: z.reg, rows: rowsOut, blurb: z.blurb, legend: lg, sites: sites.filter((s) => zoneAt(...s.g) === z).map((s) => s.id) }; }
  fs.writeFileSync(js, JSON.stringify({ N, cols, rows, lon0, lat0, step, palette, zones: zonesOut, sites: sites.map((s) => ({ id: s.id, at: s.at, g: s.g })) }));
}
console.log(`${order.length} places (${Object.entries(regCount).map(([r, n]) => n + ' ' + r).join(', ')}); ${roadsLaid} roads, ${carved} ways cut, ${filled} squares flooded, settled in ${settle} rounds, ${misfitLeft} cliff corners no tile fits${unnamed.length ? `, ${unnamed.length} places unnamed` : ''}`);
for (const [id, ms] of Object.entries(misfits)) console.log(`  ${id}: ` + ms.slice(0, 6).map((m) => `${m.x},${m.y} ${m.t} ${m.g.match(/..../g).join(' ')}`).join('; '));
console.log('recruits: ' + recruits.sort((a, b) => a.n - b.n).map((r) => `${r.n} ${r.place} [${r.at}]`).join('; '));
console.log('entrances: ' + sites.flatMap((s) => Object.entries(s.legend || {}).filter(([, d]) => d.kind === 'stairs').map(([k, d]) => `${zoneAt(...s.g).id} ${k} -> ${d.to}`)).join('; '));
