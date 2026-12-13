# Melee plan

Updated 2026-11-29. Merges `archive/docs/melee/OVERHAUL.md` (A-K) and `archive/docs/melee/combat-enhancement.md` (Part III "What survives", "Order of
work"). Open items: `HANDOFF.md`. Reports: `archive/docs/melee/reports/`. History: `archive/docs/melee/history/`. Feats: `archive/docs/melee/FEATS-AUDIT.md`.

Each step: one branch, one report, PROVISIONAL numbers with `sim/FINDINGS.md` evidence, tests and validate pass,
AI taught the new choice (review §25).

## Done
- [x] Overhaul D sims; A contest and locations; B space; C traps; E wounds (2026-11-15). F clock (2026-11-16).
- [x] Review step 1: §1 mortal/destroyed, §10 dying clock, §20 paralysis gaps, §8 big fists (2026-11-29).

## 0. Rulings
- [ ] 0.1 "What survives" table, item by item.
- [ ] 0.2 Review step 1 numbers (HANDOFF "From step 1").
- [ ] 0.3 Step F words and numbers (beat 14; Quick feats a tick a rank).
- [ ] 0.4 Older open rulings: step 2 collapses, step 8 half steps, F1-F13.

## 1. Finish review step 1
- [ ] 1.1 §18 quiet phase, bounded.
- [ ] 1.2 §20 fresh CON roll per blow on a held body.
- [ ] 1.3 Scalewards' beak: `sim/crawl.js temple_court`, AI mortal term 0.
- [ ] 1.4 Tiers run counting heroes dead.

## 2. Armor's answers (H; §6, §7, §14)
- [ ] 2.1 Gaps in plate; plate resists swords; half-swording counts.
- [ ] 2.2 STR-ratio grappling.
- [ ] 2.3 Skill in the margin vs unaware-but-standing only.
- [ ] 2.4 `sim/duels.js` knight mirror, brawler, duelist. Target: armored kills by dagger, beak, half-sword.

## 3. Plate costs, giants (§5, §8)
- [ ] 3.1 Plate penalty on helm, weight on legs.
- [ ] 3.2 Giant blow: lead, not ticks; a way under.
- [ ] 3.3 `sim/styles.js`, `sim/arena.js` open vs choke; giant tiers.

## 4. Damage by role (G)
- [ ] 4.1 Each kind best on its ground, ≈ equal per tick there. No afterblow, no thrust lead.
- [ ] 4.2 `sim/duels.js` cut vs thrust. Target: first blow wins 50-60% (now 75%).

## 5. Attributes, skills, morale (I; §4, §9, §17, §23)
- [ ] 5.1 Diminishing skill edge (d10 v d10, gaps ×≈0.5); one skill per defence.
- [ ] 5.2 Morale and yield; XP for the obstacle; other objectives.
- [ ] 5.3 `sim/swarm.js` (lone hero falls at N 3-4), `duels.js --mirror` (L10 v L1 dodge ≤ 0.9), crawl length; ≥ ⅓
  humanoid fights end by break or yield.

## 6. Cover (§19; shared with magic)
- [ ] 6.1 Soft cover from bodies; friendly fire adjacent only.
- [ ] 6.2 `sim/party-arena.js`, front-line map.

## 7. Locations, fatigue (§11, §13, §24, §15)
- [ ] 7.1 Vigor narrowed; one stamina penalty, not three.
- [ ] 7.2 Shield half of locations (experimental); §15.
- [ ] 7.3 `sim/locations.js`.

## 8. Guards and Vor (§3; experimental)
- [ ] 8.1 Duel-only prototype on `gm.html`; heroes and named foes; one guard per mook.
- [ ] 8.2 `sim/guards.js`, AI v AI, playtest. Go or no go.

## 9. Feats (J)
- [ ] 9.1 Apply F1-F13.
- [ ] 9.2 `sim/feats.js` L3, L10.

## 10. Housekeeping (K), re-tune
- [ ] 10.1 Step K; design docs to rules as built.
- [ ] 10.2 Re-tune on new world content (world phase 5): tiers per encounter, `crawl.js --campaign` per dungeon.
