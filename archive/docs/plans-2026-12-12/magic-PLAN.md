# Magic and items plan

Begun 2026-11-29. Open items: `HANDOFF.md`. Sources: spell words (`archive/docs/melee/history/PROPOSALS.md` §4,
`data/spells.yaml`); cost of magic (`archive/docs/melee/FEATS-AUDIT.md` §6); review §19-§22; epics
(`notes/bible/drafts/epics.md`); `gear-trial.md`, `archive/docs/magic/equipment-art.md`. Code: `src/rules/magic.js`, `ritual.js`,
`effects.js`, `items.js`; `src/game/equip.js`, `loot.js`. Data: `spells`, `enchantments`, `items`, `materials`,
`crafts`.

**Overhaul (the user, 2026-12-09): `OVERHAUL.md` M1-M9 first.** It replaces the spell words and the point pool; steps 2.1, 2.3, 4.1 (runes), 5.1 fold into it.

Each step: one branch, one report, PROVISIONAL numbers with evidence, tests and validate pass. Items change what a
bearer can do, never their pool.

## 1. Audit (no rule changes) -> `AUDIT.md`
- [ ] 1.1 Every word and tradition: code, cost, who carries it.
- [ ] 1.2 Every enchantment and item: built or label; where found.
- [ ] 1.3 Which foes cast; what the AI lacks.
- [ ] 1.4 Rulings list.

## 2. Casters that fight
- [x] 2.1 AI casts: words, targets, overchannel (own sight only). Done through OVERHAUL M2-M5: `ai.js castChoice` casts from preps, weighs Overchannel (`overDebt`), sees only its foes.
- [x] 2.2 Arena mage with castable spells; caster archetype in `sim/lib.js`. `mage`, `mystic`; arena `mage`; `sim/casters.js`.
- [x] 2.3 Measure casters' tiers and Arcane's cost (F11). FINDINGS "Magic M9", "Magic 2.2-2.3", "Magic F11". Rulings open (HANDOFF).

## 3. Healing and life
- [ ] 3.1 Give/Move Life prevent death, mend wounds (ruling: how much; target the dying clock).
- [ ] 3.2 Restore beyond one target; priests' raising priced.
- [x] 3.3 `sim/crawl.js` deaths a fight with and without a healer. `--heroes`, `--level`, `--mute`; FINDINGS "Magic 3.3".

## 4. Defence against magic
- [ ] 4.1 Counterspell, Reflect (reactions); Shape, Ethereal.
- [ ] 4.2 Bolts undodgeable (confirm); soft cover (melee 6).
- [ ] 4.3 Unbound summons as a third side (ruling).

## 5. Items in play
- [x] 5.1 Use an item in a fight: an action with ticks and lead. Via OVERHAUL M6: potions, scrolls, talismans (preps any holder casts), charged items. Shop potions (goods) still town-only.
- [ ] 5.2 Items by tier I-IV; loot per dungeon (world phase 4).
- [ ] 5.3 Crafting does something (`crafts.yaml`).
- [ ] 5.4 Wear and weariness over a long crawl.

## 6. Epics
- [ ] 6.1 Twelve epics -> mechanics, vessels, exclusions.
- [ ] 6.2 Build the first whose chain runs through built dungeons.

## 7. Gear on figures
- [ ] 7.1 Gear trial: waiting on the user's step 1a.
- [ ] 7.2 If it passes: `archive/docs/magic/equipment-art.md`.
