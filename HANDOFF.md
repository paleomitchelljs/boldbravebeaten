# Handoff

Last updated at commit: c941ae05

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1, 2 done; 3.1-3.9, 4.1 done (3.4: every walked city laid,
2026-11-30). Melee and magic wait unless the user says.

0. **Order (the user, 2026-11-30):** tiles and a clean world map and layout first; then build the dungeons
   with stand-in NPCs and monsters. No sprite generation or animation until the world and dungeons are built.
1. World PLAN 3.10 (world finish), steps a-f in order; tick each with its commit. PixelLab: tiles only, cap 1200
   (stop at balance 1791; `docs/guide/PIXELLAB.md`), only sets the map work shows missing. Now: 3.10c, the "Left"
   list in PLAN. Per set: `tools/w1sheet.py` (`--tone` bright greens, `--mute` sand/stone), a `w1` terrain in
   `data/tilesets.yaml`, a letter in `data/rules.yaml` and every region's `chars`, a band rule (`w1_ground` or a
   new band) in `assets/world/w1-layout.yaml`; worldgen, bundle, joins 0, "0 cliff corners", screenshot
   (`tools/shot.sh`), tests, commit.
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
