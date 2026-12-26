#!/usr/bin/env node
// Cross-reference check of data/*.yaml. Exits 1 on any problem. Run by CI before deploying.
'use strict';
const fs = require('fs');
const path = require('path');
const B = require('../tests/load.js');
const problems = B.Content.validate();

// Every file a pixellab figure's clips will ask for (as src/ui/game/sprites.js clip() and its preload build them)
// is on disk. Content.validate runs in the browser too, so the file check lives here.
const ROOT = path.join(__dirname, '..');
const DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
for (const [id, a] of Object.entries(B.Content.world.art || {})) {
  if (a.type !== 'pixellab' || !a.dir) continue;
  const missing = [];
  const want = (f) => { if (!fs.existsSync(path.join(ROOT, f))) missing.push(f); };
  for (const d of a.rotations || DIRS) want(`${a.dir}/rotations/${d}.png`);
  for (const which of ['walk', 'idle', 'attack', 'thrust', 'death', 'leap']) {
    const v = typeof a[which] === 'string' ? { anim: a[which] } : a[which];
    const c = which === 'walk' ? Object.assign({ dir: a.dir, anim: 'Walking', frames: a.walkFrames || 4, dirs: a.walks || ['east', 'west'] }, v)
      : v ? Object.assign({ dir: a.dir, frames: 4, dirs: DIRS }, v) : null;
    if (!c) continue;
    for (const d of c.dirs) for (let i = 0; i < c.frames; i++) want(`${c.dir}/animations/${c.anim}/${d}/frame_${String(i).padStart(3, '0')}.png`);
  }
  if (missing.length) problems.push(`art.${id}: ${missing.length} file(s) missing, e.g. ${missing[0]}`);
}

// Hero art (art.yaml `hero: <name>`) is that one hero's: no NPC, citizen, foe or monster wears it unless it is that
// hero (same name), and no two heroes (presets, recruits, trials) share it (the user, 2026-12-07).
{
  const art = B.Content.world.art || {};
  const heroOf = (k) => art[k] && art[k].hero;
  const readY = (f) => B.Yaml.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8')) || {};
  const artOf = (spr) => !spr ? null : typeof spr === 'string' ? (spr.startsWith('art:') ? spr.slice(4) : null) : spr.art || null;
  for (const f of ['monsters.yaml', 'foes.yaml', 'npcs.yaml', 'citizens.yaml']) {
    for (const [id, r] of Object.entries(readY(f))) {
      const a = r && artOf(r.sprite); const h = a && heroOf(a);
      if (h && r.name !== h && !(r.name || '').startsWith(h)) problems.push(`${f.replace('.yaml', '')}.${id}: wears ${h}'s hero art "${a}" (use a generic placeholder; list it in docs/guide/SPRITES.md)`);
    }
  }
  const st = B.Content.world.start || {}, seen = {};
  const heroes = [].concat(st.presets || [], st.recruits || [], ...(st.trials || []).map((t) => t.party || []));
  for (const h of heroes) {
    const a = artOf(h.look && h.look.sprite); if (!a) continue;
    const who = h.id || h.name;
    if (seen[a] && seen[a] !== who) problems.push(`start: ${who} and ${seen[a]} share art "${a}"`);
    seen[a] = who;
  }
}

// Every person standing on the world map is somebody: a stamp's townsfolk ids and data/citizens.yaml come from one citygen
// run, and an id with nobody behind it draws a stand-in.
{
  const people = B.Content.world.npcs || {}, lost = new Set();
  const walk = (o) => { if (!o || typeof o !== 'object') return; if (o.kind === 'npc' && typeof o.npc === 'string' && !people[o.npc]) lost.add(o.npc); for (const v of Object.values(o)) walk(v); };
  walk(B.Yaml.parse(fs.readFileSync(path.join(ROOT, 'data/outdoors.yaml'), 'utf8')));
  if (lost.size) problems.push(`outdoors: ${lost.size} townsfolk not in npcs.yaml or citizens.yaml, e.g. ${[...lost][0]} (run tools/citygen.js, then tools/worldgen.js)`);
}

// The open world's grounds: every pair that touches has a sheet, every ground a terrain (tools/seams.js). A warning.
{
  B.UI = B.UI || {}; require(path.join(ROOT, 'src/ui/game/tilemap.js'));
  const out = B.Yaml.parse(fs.readFileSync(path.join(ROOT, 'data/outdoors.yaml'), 'utf8')), c = require('./seams.js').census(B, out.places || out);
  if (c.bad) console.warn(`warning: ${c.bad} ground edges have no sheet, e.g. ${c.pairs[0].pair} at ${c.pairs[0].eg[0]} (tools/seams.js)`);
  if (c.bare.length) console.warn(`warning: grounds with no terrain: ${c.bare.join('; ')} (tools/seams.js)`);
}

if (problems.length) { console.error(problems.join('\n')); console.error(`\n${problems.length} problem(s).`); process.exit(1); }
console.log('data/ is consistent.');
