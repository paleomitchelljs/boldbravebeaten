# Handoff

Last updated at commit: 0a629086

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1, 2 done; 3.1-3.9, 4.1 done (3.4: every walked city laid,
2026-11-30). Melee and magic wait unless the user says.

0. **Order (the user, 2026-11-30):** tiles and a clean world map and layout first; then build the dungeons
   with stand-in NPCs and monsters. No sprite generation or animation until the world and dungeons are built.
1. Wire tile pass 2 (`assets/wip/pass2/README.md` "Not wired"; 2991 gens left, no new spend budget set: ask before
   spending) and clear the world map's open items (`docs/world/HANDOFF.md` "Open world", "Art and maps").
2. Phase 5 builds in `DUNGEONS.md` order, stand-ins allowed. Rulings still open per plan ("Rulings wanted"); ask the user per plan.
3. After editing `assets/world/cities.yaml`: full `node tools/citygen.js` (not `--only`: names shift), then
   `tools/buildings.py` per town, `node tools/worldgen.js assets/world/w1-layout.yaml`, `node tools/bundle.js`.
   `node tools/sitegaps.js` checks site overlap.
4. Python with Pillow: `~/.venvs/worldsim/bin/python`. Don't run `plaingrounds.py`/`grade.py` over the whole w1
   set. Full `node --test` ≈10 min: background.

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | Tiles wired, map clean; then phase 5 (stand-ins). |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
