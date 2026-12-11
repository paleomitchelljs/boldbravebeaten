# Handoff

Last updated at commit: 687444b4

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **Magic overhaul** (`docs/magic/OVERHAUL.md`, the user 2026-12-09/10): M1-M9 done; PLAN 2.2-2.3 done
(2026-12-11: caster archetypes `mage`/`mystic`, `sim/casters.js`, FINDINGS "Magic 2.2-2.3" and "Magic F11"). Waiting on
the user: OVERHAUL.md "Unsure", `docs/magic/HANDOFF.md` rulings (M3-M9 defaults, M9 supply, F11 Arcane worth ~0 a rank
in a fight, Spawnee can't cast before L8, mage's pair record). Meanwhile, next: magic PLAN 3.3 (`sim/crawl.js` deaths
with and without a healer: Jabiku's worth), then the World track below. World: lighting and the user's notes in
`docs/world/HANDOFF.md` ("Light and vision", "Notes") after; the user plays dungeons and coasts.

0. **Art improvement (the user's brief, 2026-12-08):** `docs/world/ART-IMPROVEMENT.md` Order all closed (2026-12-09):
   S, A, B, C, R (R1, R7 dropped), G (G1 shoals, G2 beach by relief, G3 spits, G4 decor `gap`, G5 dry buffers, G6
   checked, G7 dirt lanes). G QA: `assets/wip/artpass/shots/gqa-sheet.png`. C8 (doors, Emagrip roofs, Iitanii wall) done. Balance 1350 (refill
   2026-12-24).
   **Order (the user, 2026-11-30):** tiles and map done; now the dungeons with stand-in NPCs and monsters. No sprite
   generation or animation until the dungeons are built. PixelLab: tiles only (superseded for art by ART-IMPROVEMENT.md: kits and map objects allowed).
1. **Rulings (the user, 2026-12-05):** take each plan's defaults, no asking; world built and populated first,
   encounters and quests later. Rows 1-7 built (High Road pass, Karvar cellars, Lost temple, Exeomo mine, Chejeumu,
   Drowned Ingouma 1-2, Ihizingo, Inggomi, smaller perils, Labyrinth 1-2, Ritromgago, Ngoumigami, Shegambea, Ice fortress), waiting on the user
   playing them.
2. All 14 DUNGEONS rows built, Ingouma 3-4 and Labyrinth 3-4 included (2026-12-07). Next, in order: the user plays
   the new dungeons (world HANDOFF lists each); the cold rule for the Ice fortress (Ruling 1; with the melee track);
   then the flags tidy (`docs/world/DUNGEONS.md` loose flags) and quests on the built places (encounters and quests
   after the world, per the user 2026-12-05).
   Pattern: overworld marks on the layout site (`@` blocks on the even grid, `parity: 0`; 2x2 door blocks in 2-thick walls), interiors relinked and repopulated per the bible,
   maps kept unless broken, NPCs for the court, giants-style docile groups where a fight is not the point, tiers
   checked, plan "Built" section and Rulings heading, DUNGEONS row, FINDINGS, world HANDOFF.
3. After editing `assets/world/cities.yaml`: full `node tools/citygen.js` (not `--only`: names shift), then
   `tools/buildings.py` per town, `node tools/worldgen.js assets/world/w1-layout.yaml`, `node tools/bundle.js`.
   `node tools/sitegaps.js` checks site overlap. Preview: `node tools/worldpage.js` on worldgen `--json`; republish
   to the World HANDOFF link.
4. Python with Pillow: `~/.venvs/worldsim/bin/python`. Don't run `plaingrounds.py`/`grade.py` over the whole w1
   set. Full `node --test` ≈15 min: background. `tools/shot.sh` for in-game shots (set `Game.world.explore.x/y`).

Quest booklets (trial, 2026-12-10): `docs/world/questbooks/` (3 PDFs; `tools/questbook.sh`), waiting on the user's review.

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | Phase 6 town art: 6.2 walls and roofs. Phase 5: all rows built; user to play; cold rule. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Overhaul, 2.2-2.3 done; user's rulings; PLAN 3.3 healer crawl. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
