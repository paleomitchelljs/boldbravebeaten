# Handoff

Last updated at commit: 193b08bd

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1, 2 done; 3.1-3.9, 4.1 done (3.4: every walked city laid,
2026-11-30). Melee and magic wait unless the user says.

1. **Check in with the user** (asked for at 7000; now 7009 used, balance 2991): show the step-3 sprite list
   (`docs/world/HANDOFF.md` "PixelLab to 7000"), ask whether to spend more (idle anims for the new figures, wiring
   pass-2 tiles) or move to phase 5. Ledger: `docs/guide/ANIMATION-LEDGER.md` "Cycle of 2026-11-30".
2. Phase 5 builds in `DUNGEONS.md` order. Rulings still open per plan ("Rulings wanted"); ask the user per plan.
3. After editing `assets/world/cities.yaml`: full `node tools/citygen.js` (not `--only`: names shift), then
   `tools/buildings.py` per town, `node tools/worldgen.js assets/world/w1-layout.yaml`, `node tools/bundle.js`.
   `node tools/sitegaps.js` checks site overlap.
4. Python with Pillow: `~/.venvs/worldsim/bin/python`. Don't run `plaingrounds.py`/`grade.py` over the whole w1
   set. Full `node --test` ≈10 min: background.

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | Check in (7000 reached); phase 5. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
