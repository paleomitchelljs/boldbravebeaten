# Handoff

Last updated at commit: 313b0135

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1, 2 done; 3.1-3.9, 4.1 done (3.4: every walked city laid,
2026-11-30). Melee and magic wait unless the user says.

1. PixelLab: spend to ≥ 7000 used this cycle, then check in (the user, 2026-11-30; `docs/guide/PIXELLAB.md`
   "Extended"). Tiles first (`assets/wip/pass2/README.md`, `ids.txt`; fetch and view each batch, log it), then step 2:
   animate the gaps in a new ledger section (`docs/guide/ANIMATION-LEDGER.md`): Jabiku walk; spectre attack, death;
   gowra walk, attack, death; farmer, old man attack, death; warrior woman, bear death; Tevax attack; the user's
   unanimated figures (Frogfolk Ghoul, Ice giant 2ca8dcd9, Lizardfolk Wight dc893b06, Gargoyle b095f20b, Thief
   40420879, Thysgnon df280cd4). Then step 4: the White (`Vox` 890bfe67). At 7000 used, stop and ask.
2. Phase 5 builds in `DUNGEONS.md` order. Rulings still open per plan ("Rulings wanted"); ask the user per plan.
3. After editing `assets/world/cities.yaml`: full `node tools/citygen.js` (not `--only`: names shift), then
   `tools/buildings.py` per town, `node tools/worldgen.js assets/world/w1-layout.yaml`, `node tools/bundle.js`.
   `node tools/sitegaps.js` checks site overlap.
4. Python with Pillow: `~/.venvs/worldsim/bin/python`. Don't run `plaingrounds.py`/`grade.py` over the whole w1
   set. Full `node --test` ≈10 min: background.

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | PixelLab spend to 7000 (tiles, then step 2); phase 5. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
