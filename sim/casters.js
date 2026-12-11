#!/usr/bin/env node
/*
 * Casters against fighters (magic PLAN 2.2-2.3): each caster against each fighter archetype of its own level, one on
 * one, in an open field and a 12 x 6 room; and in a pair (a knight and the caster against a knight and a sellsword).
 * A sellsword runs the same card as the fighters' yardstick.
 *
 *   node sim/casters.js [--n 20] [--levels 1,3,5,8] [--casters mage,mystic,cleric,spellsword] [--no-pairs]
 *     [--set key=value ...]
 */
'use strict';
const L = require('./lib');
const { makeCombatant, plan } = require('./arena');
const { CONFIG } = L;

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const N = Number(opt('n', 20));
const LEVELS = opt('levels', '1,3,5,8').split(',').map(Number);
argv.forEach((a, i) => {
  if (a !== '--set') return;
  const [k, v] = argv[i + 1].split('=');
  const keys = k.split('.');
  let o = CONFIG;
  for (const key of keys.slice(0, -1)) o = o[key];
  o[keys[keys.length - 1]] = JSON.parse(v);
});

// Casters: [armor class, arena strategy]. Jabiku and Spawnee in leather (their padded is not an arena class).
const CASTERS = {
  mage: ['unarmored', 'mage'],
  mystic: ['unarmored', 'mystic'],
  cleric: ['light', 'cleric'],
  spellsword: ['light', 'magic'],
  sellsword: ['medium', 'shield'],
};
const FIGHTERS = ['militia', 'sellsword', 'knight', 'heavy', 'duelist', 'brute'];
const ROOMS = { open: { w: 20, h: 12 }, room: { w: 12, h: 6 } };
const PICK = opt('casters', Object.keys(CASTERS).join(',')).split(',');

function caster(key, level, side) {
  const [armor, strat] = CASTERS[key];
  if (strat === 'mystic') {
    const P = Object.assign({}, L.ARCHETYPES.mystic);
    return L.build(P, { level, quality: 'standard', name: `mystic [${side}]` });
  }
  return makeCombatant(armor, strat, side, { level });
}
const fighter = (arch, level, side) => L.build(arch, { level, quality: 'standard', name: `${arch} [${side}]` });

const pct = (x) => (100 * x).toFixed(0);
(async () => {
  const out = [];
  console.log(`n ${N} a cell; caster's win % (timeouts half). Levels ${LEVELS.join(', ')}.\n`);
  for (const lv of LEVELS) {
    console.log(`## Level ${lv}\n`);
    console.log(`| Caster | ${FIGHTERS.map((f) => f + ' open/room').join(' | ')} | Mean | Pair |`);
    console.log(`|---|${FIGHTERS.map(() => '---|').join('')}---|---|`);
    for (const k of PICK) {
      const cells = [];
      let sum = 0;
      for (const f of FIGHTERS) {
        const r = [];
        for (const [rk, grid] of Object.entries(ROOMS)) {
          const s = await L.series(N, () => caster(k, lv, 'A'), () => fighter(f, lv, 'B'), grid, { seed: 4000 + lv * 100 });
          const w = s.winA + s.timeout / 2;
          r.push(w);
          sum += w;
          out.push({ level: lv, caster: k, foe: f, room: rk, win: w, beats: s.meanBeats });
        }
        cells.push(r.map(pct).join('/'));
      }
      let pair = '';
      if (!argv.includes('--no-pairs')) {
        const s = await L.series(N, () => [fighter('knight', lv, 'A1'), caster(k, lv, 'A2')], () => [fighter('knight', lv, 'B1'), fighter('sellsword', lv, 'B2')], ROOMS.open, { seed: 9000 + lv * 100 });
        pair = pct(s.winA + s.timeout / 2);
        out.push({ level: lv, caster: k, foe: 'knight+sellsword', room: 'pair', win: s.winA + s.timeout / 2, beats: s.meanBeats });
      }
      console.log(`| ${k} | ${cells.join(' | ')} | ${pct(sum / (FIGHTERS.length * 2))} | ${pair} |`);
    }
    console.log('');
  }
  if (opt('json', null)) require('fs').writeFileSync(opt('json'), JSON.stringify(out, null, 1));
})();
