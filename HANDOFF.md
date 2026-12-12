# Handoff

Last updated at commit: 953f1d82

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
2026-12-12 (the user): combat "Close in" (`docs/melee/HANDOFF.md` "Combat UI") and reagent traits
(`docs/magic/OVERHAUL.md` "Reagents") built; rare reagents several traits; spell ranges lengthened. Waiting on the user: feel both in play; name the next
combat clunk; rule level-8 spell damage (`docs/magic/HANDOFF.md`).

Playtest art bugs (the user, 2026-12-12) fixed: `docs/world/ART-IMPROVEMENT.md` "Playtest bugs" (worldgen inlets,
ponds, bogs, straight bridges, block mountain tiers; sea tint over moving water; soft dark; Bull crypt temple and
exits; building foot/eave shade, facade variants). Waiting on the user: walk them; rule Moelra's Clean Wall face
(`docs/world/HANDOFF.md` "Playtest bugs"). Otherwise as below.

Active track: **Magic overhaul** (`docs/magic/OVERHAUL.md`, the user 2026-12-09/10): M1-M9 done; PLAN 2.2-2.3, 3.3 done
(2026-12-11: `sim/casters.js`; `sim/crawl.js --heroes/--level/--mute`; FINDINGS "Magic 2.2-2.3", "Magic F11", "Magic
3.3"). Waiting on the user: OVERHAUL.md "Unsure", `docs/magic/HANDOFF.md` rulings (M3-M9 defaults, M9 supply, F11
Arcane worth ~0 a rank, Spawnee can't cast before L8, mage's pair record, healer worth less than an archer at L1,
karvar_shrines ghost stalemate). World 2026-12-11: "Light and vision" built (carried torches/lanterns, map lights,
`look.lit`, no circle outdoors); Notes: Venril's sprite off townsfolk, lizard guards checked, prop margin for pop-in
(`docs/world/HANDOFF.md`). Waiting on the user: walk dark dungeons (torches, which places `lit`), say where houses
still pop, the rest of the "cell transitions" note, houses-look-like-tiles. World PLAN 6.3-6.4 done 2026-12-11 (tiler
`seam` decor: verges on every paving set; ART-IMPROVEMENT log). 6.5: group 1 (town figures, 112) and rows 1-2 (western townsfolk, recurring monsters, 146) made and wired 2026-12-11, dried keeper remade (13), balance 1079 (ledger "Cycle of 2026-12-11"). Bestiary https://claude.ai/artifact/DjXewMEZCYKc7miB1rpmU5 (`tools/bestiary.js`, copy `notes/bestiary.html`). Pre-PixelLab creature sheets archived 2026-12-11 (`art/archive/`); Drake, Wyvern, Giant constrictor, Giant rat now stock figures (SPRITES.md "archive" rows); Ogre wears `hill-giant`. Waiting on the user: rows 3-4 of the ranking (unique bosses ~300, large/non-humanoid ~150-200) and the stock figures; 6.7 (roll-out,
≤ 1000) largely done by ART-IMPROVEMENT: close it or name sets. Flags tidy done 2026-12-12 (`tools/flags.js`, test
`tests/flags.test.js`: every read flag has a setter; new NPCs `zhulu_mazhaze` Numbagagu, `imri_javar` Iitanii; Lodge
oath topics; `palace_throne`, `old_wound` retired). Without a ruling: cold rule (Ice fortress, with melee: OVERWORLD §6),
then quests on the built places (DUNGEONS "Quests and flags"; 124 set-never-read flags are their hooks).

0. **Art improvement (the user's brief, 2026-12-08):** `docs/world/ART-IMPROVEMENT.md` Order all closed (2026-12-09):
   S, A, B, C, R (R1, R7 dropped), G (G1 shoals, G2 beach by relief, G3 spits, G4 decor `gap`, G5 dry buffers, G6
   checked, G7 dirt lanes). G QA: `assets/wip/artpass/shots/gqa-sheet.png`. C8 (doors, Emagrip roofs, Iitanii wall) done. Balance 1079 (refill
   2026-12-24).
   **Order (the user, 2026-11-30):** tiles and map done; now the dungeons with stand-in NPCs and monsters. No sprite
   generation or animation until the dungeons are built. PixelLab: tiles only (superseded for art by ART-IMPROVEMENT.md: kits and map objects allowed).
1. **Rulings (the user, 2026-12-05):** take each plan's defaults, no asking; world built and populated first,
   encounters and quests later. Rows 1-7 built (High Road pass, Karvar cellars, Lost temple, Exeomo mine, Chejeumu,
   Drowned Ingouma 1-2, Ihizingo, Inggomi, smaller perils, Labyrinth 1-2, Ritromgago, Ngoumigami, Shegambea, Ice fortress), waiting on the user
   playing them.
2. All 14 DUNGEONS rows built, Ingouma 3-4 and Labyrinth 3-4 included (2026-12-07). Next, in order: the user plays
   the new dungeons (world HANDOFF lists each); the cold rule for the Ice fortress (Ruling 1; with the melee track);
   flags tidy done 2026-12-12; then quests on the built places (encounters and quests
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

Quest booklets (trial, 2026-12-10): `notes/questbooks/` (local, git-ignored; 3 PDFs; `tools/questbook.sh`), waiting on the user's review.

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | Phase 6: 6.3-6.4 done; 6.5 group 1, rows 1-2 done, rows 3-4 to rule; 6.7 ruling. Light and vision built. Phase 5: all rows built; user to play; cold rule. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Overhaul, 2.2-2.3, 3.3 done; user's rulings. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
