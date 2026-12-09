# Handoff

Last updated at commit: fe6180a1

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1-3 done (3.10 world finish, 2026-11-30); 4.1 done. Melee and
magic wait unless the user says.

0. **Art improvement (the user's brief, 2026-12-08):** work `docs/world/ART-IMPROVEMENT.md` in its Order, logging each
   item there (State column + Log). Done: S1-S4, phase A, phase B (merged 2026-12-08: slate/chalk cliffs, slate-over-sea
   sheet with foam and the tiler's `alwaysCut`, sea rocks as `coast` scatter, reed shallows, old sheets in
   `assets/wip/artpass/retired/`), R2-R6. Open from earlier: A1 limestone/floor (old sheet kept), G3 fixes. Next:
   phase C from C1 (Isdi kit re-roll; check world PLAN 6.2 first: Barjiy kits were re-rolled 2026-12-07, so C1 may be
   a check, not a spend), C2-C7; then R1, R7, G1-G7 (G: also the straight one-square `reedbed` rows). Balance 1528;
   phase C stop 50 this cycle (refill 2026-12-24). Contact sheets `assets/wip/artpass/shots/bqa{,-dusk,-night}-sheet.png`.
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

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | Phase 6 town art: 6.2 walls and roofs. Phase 5: all rows built; user to play; cold rule. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
