# Magic and items build

Goals: `docs/GOALS.md` "Magic and items". Design: `OVERHAUL.md` (prepared spells, components, reagents; log). Open
items: `docs/ISSUES.md`. Code: `src/rules/magic.js`, `ritual.js`, `effects.js`, `items.js`; `src/game/equip.js`,
`loot.js`. Data: `spells`, `enchantments`, `items`, `materials`, `crafts`.

Each step: tests and validate pass; PROVISIONAL numbers in `rules.yaml`/`config.js`, evidence in `sim/FINDINGS.md`.

## Done
| Step | When |
|---|---|
| Overhaul M1-M9: components, named spells, preps, schools, enemy casters, forms and charges, runes and wards, bind item, sims | 2026-12-09/10 |
| 2.1-2.3 casters that fight (AI casts from preps; `sim/casters.js`; Arcane's cost measured) | 2026-12-10/11 |
| 3.3 crawl deaths with and without a healer | 2026-12-11 |
| 5.1 items in a fight (via M6) | 2026-12-10 |
| Reagent traits (one a good; rare ones several); spell ranges lengthened | 2026-12-12 |

## Open
| # | Step |
|---|---|
| 1 | Audit -> `AUDIT.md`: every spell, enchantment and item (built or label, where found); which foes cast, what the AI lacks |
| 3.1 | Heal and Lifegift prevent death and mend wounds (how much: ruling) |
| 3.2 | Restore beyond one target; priests' raising priced |
| 4.1 | Counterspell, Reflect (reactions); Shape, Ethereal |
| 4.2 | Bolts undodgeable (confirm); soft cover (melee 6) |
| 4.3 | Unbound summons as a third side (ruling) |
| 5.2 | Items by tier I-IV; loot per dungeon (= melee 10 re-tune) |
| 5.3 | Crafting does something (`crafts.yaml`) |
| 5.4 | Wear and weariness over a long crawl |
| 6 | Epics: twelve to mechanics; build the first whose chain runs through built dungeons |
| 7 | Gear on figures: trial waits on the user's step 1a (`gear-trial.md`) |
