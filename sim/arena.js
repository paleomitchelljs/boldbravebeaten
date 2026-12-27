#!/usr/bin/env node
/*
 * Arena: every armor class × fighting strategy against every other, in an open
 * field and in close quarters.
 *
 *   node sim/arena.js [--n 40] [--level 5] [--out sim/results/arena] [--keys heavy/shield,…] [--no-magic] [--set key=value ...]
 *
 * Combatants are an armor class × a strategy; the strategies are sim/lib.js's archetypes and start.yaml heroes' plans
 * (rebuilt 2026-11-14: the old lists named retired feats and verbs).
 *
 * Writes arena.json (everything the results page needs), report.md and
 * matchups.csv (one row per pairing per arena, for R).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib');
const { C, CONFIG } = L;

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const N = Number(arg('n', 40));
const LEVEL = Number(arg('level', 5));
const OUT = arg('out', path.join(__dirname, 'results', 'arena'));
argv.forEach((a, i) => {
  if (a !== '--set') return;
  const [k, v] = argv[i + 1].split('=');
  const keys = k.split('.');
  let o = CONFIG;
  for (const key of keys.slice(0, -1)) o = o[key];
  o[keys[keys.length - 1]] = JSON.parse(v);
});

const ARENAS = {
  open: { label: 'Open field', w: 20, h: 12 },
  close: { label: 'Close quarters', w: 6, h: 2 },
};

// The armor classes: what is worn, and what wearing it well costs (armor feats first, armor skill ranks by stage).
// A strategy's own armor feats and armor ranks are dropped and these put in their place.
const ARMOR = {
  heavy: { label: 'Heavy', armor: 'plate', feats: ['plate_mobility', 'plate_endurance', 'plate_mobility'], skills: [{ armor: 5 }, { armor: 7 }, { armor: 9 }] },
  medium: { label: 'Medium', armor: 'mail', feats: ['mail_mobility', 'mail_endurance'], skills: [{ armor: 4 }, { armor: 6 }, { armor: 7 }] },
  light: { label: 'Light', armor: 'leather', feats: ['light_armor_training'], skills: [{ armor: 2 }, { armor: 3 }] },
  unarmored: { label: 'Unarmored', armor: null, feats: [], skills: [] },
};
const ARMOR_FEATS = new Set(['light_armor_training', 'mail_mobility', 'mail_endurance', 'plate_mobility', 'plate_endurance']);

// The fighting strategies (rebuilt 2026-11-14, OVERHAUL.md (git history) step D): each is one of sim/lib.js's archetypes, or a
// start.yaml hero's plan (attributes, weapons, skills, feats, spells), so it names only feats and skills that exist (the
// old lists named retired ones and fought without them). The mind mage (Enchanter) is gone: no hero or archetype
// plans one.
const STRATEGY = {
  twoHanded: { label: 'Two-handed', from: 'heavy' },
  shield: { label: 'Sword & shield', from: 'sellsword' },
  grappler: { label: 'Grappler', from: 'brawler', policy: { grappler: true } },
  duelist: { label: 'Rapier & dagger', from: 'duelist', offhand: 'parryingDagger' },
  archery: { label: 'Archery', hero: 'lorc' },
  magic: { label: 'Spellsword (fire)', hero: 'spawnee' },
  cleric: { label: 'Life mage', hero: 'jabiku' },
  mage: { label: 'Fire mage', from: 'mage' },
};

// A start.yaml hero's plan as an archetype.
function heroPlan(id) {
  const B = L.B;
  const h = B.World.heroes().find((x) => x.id === id);
  if (!h) throw new Error('sim/arena: no start.yaml hero ' + id);
  const kit = ((B.Content.world.start || {}).kits || []).find((k) => k.id === h.kit) || {};
  const wi = h.weaponItems || [];
  return {
    attrs: h.attrs, skills: h.skills, feats: h.feats, spells: h.spells, arrows: h.arrows || kit.arrows || 0,
    weapon: wi[0] ? wi[0].weapon : kit.wield || null, sidearm: wi[1] ? wi[1].weapon : kit.sidearm || null,
    shield: h.shieldItem ? [h.shieldItem.shield, h.shieldItem.material || 'wood'] : h.shieldItem === null ? null : kit.shield ? [kit.shield, 'wood'] : null,
  };
}

// The strategy's plan in the armor class: armor feats and ranks swapped for the class's.
function plan(armorKey, stratKey) {
  const A = ARMOR[armorKey], S = STRATEGY[stratKey];
  if (!A || !S) throw new Error(`sim/arena: no such combatant ${armorKey}/${stratKey}`);
  const base = S.hero ? heroPlan(S.hero) : L.ARCHETYPES[S.from];
  const stages = Math.max(base.skills.length, A.skills.length);
  const skills = [];
  for (let i = 0; i < stages; i++) {
    const own = Object.assign({}, base.skills[i] || {});
    delete own.armor;
    skills.push(Object.assign({}, A.skills[i] || {}, own));
  }
  return Object.assign({}, base, {
    label: `${A.label} ${S.label}`, armor: A.armor ? [A.armor, 'full'] : null, skills,
    feats: A.feats.concat(base.feats.filter((f) => !ARMOR_FEATS.has(f))),
    offhand: S.offhand || base.offhand || null, policy: Object.assign({}, base.policy || {}, S.policy || {}),
  });
}

// opts: { level, quality (gear), magical (weapons carry an enchantment: they hurt the incorporeal) }.
function makeCombatant(armorKey, stratKey, side, opts) {
  opts = opts || {};
  const P = plan(armorKey, stratKey);
  const c = L.build(P, { level: opts.level || LEVEL, quality: opts.quality || 'standard', name: `${P.label} [${side}]` });
  if (!c.wield && c.sidearm) c.wield = c.sidearm;
  if (opts.magical) for (const w of c.weapons) w.magical = true;
  return c;
}

// Magic users are back with the magic overhaul (they were left out while magic was a stub).
// Pass --no-magic to leave them out.
if (argv.includes('--no-magic')) { delete STRATEGY.magic; delete STRATEGY.cleric; delete STRATEGY.mage; }

const KEYS = [];
for (const a of Object.keys(ARMOR)) for (const s of Object.keys(STRATEGY)) KEYS.push(a + '/' + s);
// --keys heavy/shield,light/archery: only those combatants (a quick look, or a test).
if (arg('keys', null)) { const only = arg('keys').split(','); for (const k of only) if (!KEYS.includes(k)) throw new Error('sim/arena: no such combatant ' + k); KEYS.splice(0, KEYS.length, ...only); }

// ---- Event counting from the fight log ---------------------------------------
const EVENTS = {
  // Tested against the text after the acting character's name.
  windUps: /^ begins .*: it lands at tick/, windLost: /^'s .* is spoiled \(/, powerHits: /^'s Powerful (swing|thrust) .* hits /,
  shots: /^'s Shoot \(arrow\) /, shotHits: /^'s Shoot \(arrow\) hits /,
  spells: /^'s (Attack|Launch) \+ /, spellHits: /^'s (Attack|Launch) \+ .* hits /,
  noPower: /^ can't draw enough power/,
  closeHits: /^'s .*\((up close|cramped)/, tooClose: /^'s .* is too close\./, outOfReach: /^'s .* is out of reach\./,
  exhausted: /^ is too exhausted /, blocks: /^ blocks /, parries: /^ parries /, offParries: /^ catches on the parrying dagger /, dodges: /^ dodges /,
  hits: /^'s .* hits /, sidearmDraws: /^ (drops .* and )?draws Dagger/, readiesMain: /^ (drops .* and )?(readies|picks up) /, drops: /^ drops [^.]*\.$/,
  shieldsBroken: /^ blocks .*(BREAKS it|SHATTERS|is destroyed)/, shoves: /^ shoves /, shoveFails: /^'s shove fails/,
};

function countEvents(log, nameA, nameB) {
  const out = { A: {}, B: {} };
  for (const k of Object.keys(EVENTS).concat(['backlash'])) { out.A[k] = 0; out.B[k] = 0; }
  for (const l of log) {
    const t = l.text || '';
    if (t.startsWith('Backlash: ')) {
      const who = t.slice(10).startsWith(nameA) ? 'A' : 'B';
      out[who].backlash++;
      continue;
    }
    const side = t.startsWith(nameA) ? 'A' : t.startsWith(nameB) ? 'B' : null;
    if (!side) continue;
    const rest = t.slice((side === 'A' ? nameA : nameB).length);
    for (const [k, re] of Object.entries(EVENTS)) if (re.test(rest)) out[side][k]++;
  }
  return out;
}

if (require.main !== module) {
  module.exports = { makeCombatant, plan, ARENAS, KEYS, ARMOR, STRATEGY };
  return;
}

// ---- Run ----------------------------------------------------------------------
(async () => {
  const t0 = Date.now();
  const results = {};
  const fightsRows = [];
  for (const [arenaKey, arena] of Object.entries(ARENAS)) {
    results[arenaKey] = {};
    process.stderr.write(`${arena.label}: `);
    for (let i = 0; i < KEYS.length; i++) {
      for (let j = i + 1; j < KEYS.length; j++) {
        const ka = KEYS[i], kb = KEYS[j];
        const agg = { n: 0, winA: 0, winB: 0, draw: 0, timeout: 0, beats: [], deadA: 0, deadB: 0, koA: 0, koB: 0, evA: {}, evB: {} };
        for (let f = 0; f < N; f++) {
          const seed = 7000 + f + 97 * i + 13 * j;
          const a = makeCombatant(...ka.split('/'), 'A');
          const b = makeCombatant(...kb.split('/'), 'B');
          const r = await L.fight({ A: a, B: b, grid: { w: arena.w, h: arena.h }, seed, maxBeats: 30, keepLog: true });
          agg.n++;
          if (r.winner === 'A') agg.winA++;
          else if (r.winner === 'B') agg.winB++;
          else if (r.winner === 'draw') agg.draw++;
          else agg.timeout++;
          agg.beats.push(r.beats);
          if (a.status.dead) agg.deadA++; else if (!C.isActive(a)) agg.koA++;
          if (b.status.dead) agg.deadB++; else if (!C.isActive(b)) agg.koB++;
          const ev = countEvents(r.log, a.name, b.name);
          for (const k of Object.keys(ev.A)) { agg.evA[k] = (agg.evA[k] || 0) + ev.A[k]; agg.evB[k] = (agg.evB[k] || 0) + ev.B[k]; }
        }
        agg.beats.sort((x, y) => x - y);
        agg.medRounds = agg.beats[Math.floor(agg.n / 2)];
        agg.meanBeats = agg.beats.reduce((t, x) => t + x, 0) / agg.n;
        delete agg.beats;
        results[arenaKey][ka + '|' + kb] = agg;
        fightsRows.push([arenaKey, ka, kb, agg.n, agg.winA / agg.n, agg.winB / agg.n, agg.draw / agg.n, agg.timeout / agg.n, agg.medRounds, agg.meanBeats.toFixed(2)]);
      }
      process.stderr.write('.');
    }
    process.stderr.write('\n');
  }

  // ---- Aggregates -------------------------------------------------------------
  const view = {}; // view[arena][a][b] = win rate of a against b
  const agg = {};
  for (const arenaKey of Object.keys(ARENAS)) {
    view[arenaKey] = {};
    const per = {};
    for (const k of KEYS) { view[arenaKey][k] = {}; per[k] = { wins: 0, games: 0, beats: 0, deaths: 0, kos: 0, losses: 0, timeouts: 0, ev: {} }; }
    for (const [pair, r] of Object.entries(results[arenaKey])) {
      const [ka, kb] = pair.split('|');
      view[arenaKey][ka][kb] = r.winA / r.n;
      view[arenaKey][kb][ka] = r.winB / r.n;
      per[ka].wins += r.winA; per[kb].wins += r.winB;
      per[ka].games += r.n; per[kb].games += r.n;
      per[ka].beats += r.meanBeats * r.n; per[kb].beats += r.meanBeats * r.n;
      per[ka].deaths += r.deadA; per[kb].deaths += r.deadB;
      per[ka].kos += r.koA; per[kb].kos += r.koB;
      per[ka].losses += r.winB; per[kb].losses += r.winA;
      per[ka].timeouts += r.timeout; per[kb].timeouts += r.timeout;
      for (const k of Object.keys(r.evA)) { per[ka].ev[k] = (per[ka].ev[k] || 0) + r.evA[k]; per[kb].ev[k] = (per[kb].ev[k] || 0) + r.evB[k]; }
    }
    agg[arenaKey] = {};
    for (const k of KEYS) {
      const p = per[k];
      const ev = {};
      for (const e of Object.keys(p.ev)) ev[e] = p.ev[e] / p.games;
      agg[arenaKey][k] = { avgWin: p.wins / p.games, meanBeats: p.beats / p.games, deathRate: p.deaths / p.games, koRate: p.kos / p.games, timeoutRate: p.timeouts / p.games, perFight: ev };
    }
  }
  // Group rollups (strategy × strategy and armor × armor), each averaged over the other factor.
  function rollup(arenaKey, groupIdx) {
    const groups = groupIdx === 0 ? Object.keys(ARMOR) : Object.keys(STRATEGY);
    const m = {};
    for (const g1 of groups) {
      m[g1] = {};
      for (const g2 of groups) {
        let sum = 0, n = 0;
        for (const a of KEYS) for (const b of KEYS) {
          if (a === b || a.split('/')[groupIdx] !== g1 || b.split('/')[groupIdx] !== g2) continue;
          sum += view[arenaKey][a][b]; n++;
        }
        m[g1][g2] = n ? sum / n : null;
      }
    }
    return m;
  }
  const rollups = {};
  for (const arenaKey of Object.keys(ARENAS)) rollups[arenaKey] = { armor: rollup(arenaKey, 0), strategy: rollup(arenaKey, 1) };

  const combatants = KEYS.map((k) => {
    const [a, s] = k.split('/');
    const c = makeCombatant(a, s, 'A');
    return {
      key: k, armor: a, strategy: s, label: `${ARMOR[a].label} ${STRATEGY[s].label}`,
      maxStamina: C.maxStamina(c), con: C.attr(c, 'CON'), regen: C.regen(c), preps: L.B.Magic.prepsOf(c).reduce((t, p) => t + p.n, 0),
      feats: Object.entries(c.feats).map(([f, r]) => (r > 1 ? `${L.B.DATA.FEATS[f].name} ${r}` : L.B.DATA.FEATS[f].name)),
      attacks: C.attackOptions(c).filter((o) => !o.unarmed).map((o) => ({ label: o.label, ticks: o.ticks, lead: o.lead, stamina: o.stamina, range: [o.minRange, o.maxRange], damage: o.damage, windUp: !!o.windUp, prep: !!o.prep })),
    };
  });

  const data = {
    generated: new Date().toISOString(), n: N, level: LEVEL, seconds: Math.round((Date.now() - t0) / 1000),
    arenas: ARENAS, armorClasses: Object.fromEntries(Object.entries(ARMOR).map(([k, v]) => [k, v.label])),
    strategies: Object.fromEntries(Object.entries(STRATEGY).map(([k, v]) => [k, v.label])),
    combatants, view, agg, rollups, results,
  };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'arena.json'), JSON.stringify(data));
  fs.writeFileSync(path.join(OUT, 'matchups.csv'), ['arena,a,b,n,win_a,win_b,draw,timeout,median_rounds,mean_rounds'].concat(fightsRows.map((r) => r.join(','))).join('\n') + '\n');

  // ---- Markdown summary -------------------------------------------------------
  const pct = (x) => (x == null ? '—' : Math.round(100 * x) + '%');
  let md = `# Arena\n\nLevel ${LEVEL}, ${N} fights per pairing per arena, ${data.seconds} s. Generated by \`node sim/arena.js\`.\n`;
  for (const [ak, arena] of Object.entries(ARENAS)) {
    md += `\n## ${arena.label} (${arena.w}×${arena.h})\n\n### Strategy vs strategy (row's win rate, averaged over armor)\n\n`;
    const S = Object.keys(STRATEGY);
    md += '| | ' + S.map((s) => STRATEGY[s].label).join(' | ') + ' |\n|' + '---|'.repeat(S.length + 1) + '\n';
    for (const a of S) md += `| ${STRATEGY[a].label} | ` + S.map((b) => pct(rollups[ak].strategy[a][b])).join(' | ') + ' |\n';
    md += `\n### Average win rate by armor and strategy\n\n| | ` + S.map((s) => STRATEGY[s].label).join(' | ') + ' |\n|' + '---|'.repeat(S.length + 1) + '\n';
    for (const a of Object.keys(ARMOR)) md += `| ${ARMOR[a].label} | ` + S.map((s) => pct(agg[ak][a + '/' + s] && agg[ak][a + '/' + s].avgWin)).join(' | ') + ' |\n';
  }
  fs.writeFileSync(path.join(OUT, 'report.md'), md);
  console.log(md);
})();
