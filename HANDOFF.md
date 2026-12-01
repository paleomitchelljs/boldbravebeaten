# Handoff

Last updated at commit: 2f9bb8d2

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1-3 done (3.10 world finish, 2026-11-30); 4.1 done. Melee and
magic wait unless the user says.

0. **Order (the user, 2026-11-30):** tiles and map done; now the dungeons with stand-in NPCs and monsters. No sprite
   generation or animation until the dungeons are built. PixelLab: tiles only, stop at balance 1791.
1. Phase 5.1, `docs/world/DUNGEONS.md` row 1, High Road pass (`docs/world/dungeons/high_road_pass.md`). Its
   "Rulings wanted" (11) were put to the user 2026-11-30: record the answers in the plan (Status: ruled <date>), then
   build on a branch: maps (overlays A, C, D; doors B, D2, E), data, encounters (stand-ins), checks, sims; tick the
   plan and the DUNGEONS row. No answers: ask again; don't build on defaults.
2. Then rows 2+ in order, each plan's rulings asked before building.
3. After editing `assets/world/cities.yaml`: full `node tools/citygen.js` (not `--only`: names shift), then
   `tools/buildings.py` per town, `node tools/worldgen.js assets/world/w1-layout.yaml`, `node tools/bundle.js`.
   `node tools/sitegaps.js` checks site overlap. Preview: `node tools/worldpage.js` on worldgen `--json`; republish
   to the World HANDOFF link.
4. Python with Pillow: `~/.venvs/worldsim/bin/python`. Don't run `plaingrounds.py`/`grade.py` over the whole w1
   set. Full `node --test` ≈15 min: background. `tools/shot.sh` for in-game shots (set `Game.world.explore.x/y`).

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | Phase 5: High Road pass rulings, then build. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
