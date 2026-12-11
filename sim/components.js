#!/usr/bin/env node
/*
 * Component supply (docs/magic/OVERHAUL.md M9): what a place's foes drop in spell components, and how many preps
 * that buys. Every group on the place's map is killed once (no fight: Loot.fromFoe on each foe), --n times over.
 * Foes only: chests, hoards and shops are not counted.
 *
 *   node sim/components.js <place> [<place>…] [--n 200] [--seed 7]
 *
 * Reports, a place a clear: component units by grade (common, moderate, potent; gems apart), and the preps they buy:
 * tier I (two commons), tier II (two commons and a moderate), tier III (as II and a moderate gem).
 */
'use strict';
const path = require('path');
const B = require(path.join(__dirname, '..', 'tests', 'load.js'));
const { World, Explore, Rand, Loot, Enemies, Items } = B;

const argv = process.argv.slice(2);
const flags = {}, places = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) flags[argv[i].slice(2)] = argv[++i];
  else places.push(argv[i]);
}
const N = Number(flags.n || 200);
Rand.seed(Number(flags.seed || 7));
if (!places.length) { console.error('usage: node sim/components.js <place> [<place>…] [--n 200]'); process.exit(1); }

const arrival = (place) => (Explore.findChar(place, '<') ? '<' : 'S');
const r1 = (x) => (Math.round(x * 10) / 10).toFixed(1);

console.log('place | groups | foes | common | moderate | potent | gems (1/2/3) | preps I | II | III');
console.log('---|---|---|---|---|---|---|---|---|---');
for (const place of places) {
  const world = World.create(World.presetParty(), { log: false });
  Explore.enter(world, place, arrival(place));
  const g = Explore.here(world);
  const groups = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const def = g.legend[g.rows[y][x]];
    if (def && def.kind === 'monster') groups.push(Explore.encounterSpec(world, def));
  }
  const sum = { 1: 0, 2: 0, 3: 0 }, gem = { 1: 0, 2: 0, 3: 0 };
  let foes = 0, I = 0, II = 0, III = 0;
  for (let i = 0; i < N; i++) {
    const got = { 1: 0, 2: 0, 3: 0 }, gems = { 1: 0, 2: 0, 3: 0 };
    for (const spec of groups) for (const f of spec.foes || []) {
      if (!f.monster || !Enemies.MONSTERS[f.monster]) continue;
      for (let k = 0; k < Math.max(1, Number(f.n) || 1); k++) for (const foe of Enemies.makeMonster(f.monster)) {
        if (i === 0) foes++;
        for (const q of Loot.fromFoe(foe).goods) {
          const c = Items.componentOf(q.id);
          if (!c) continue;
          (c.kind === 'gem' ? gems : got)[c.grade] += q.n;
        }
      }
    }
    for (const k of [1, 2, 3]) { sum[k] += got[k]; gem[k] += gems[k]; }
    // Preps bought, the dearest first: III (2 commons, a moderate, a moderate gem), II (2 commons, a moderate), I (2 commons).
    let c = got[1], m = got[2] + got[3], gm = gems[2] + gems[3];
    const iii = Math.min(Math.floor(c / 2), m, gm); c -= 2 * iii; m -= iii;
    const ii = Math.min(Math.floor(c / 2), m); c -= 2 * ii;
    III += iii; II += ii; I += Math.floor(c / 2);
  }
  console.log(`${place} | ${groups.length} | ${foes} | ${r1(sum[1] / N)} | ${r1(sum[2] / N)} | ${r1(sum[3] / N)} | ${r1(gem[1] / N)}/${r1(gem[2] / N)}/${r1(gem[3] / N)} | ${r1(I / N)} | ${r1(II / N)} | ${r1(III / N)}`);
}
