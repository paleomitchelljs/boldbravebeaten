# Handoff

Last updated at commit: 52068e67

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1, 2 done; 3.1-3.3, 3.5-3.7 done; 3.4 all but walked street plans (2026-11-30).
PixelLab budget spent (6952, stop 6918): no generating without a new budget. Melee and magic wait unless the user says.

1. World 3.8 checks: tests, validate, pace, walls/diagonals/joins, tiers (`node tools/tiers.js --enc <place>/stand<n>`
   over the standing groups), reachability from each start, screenshots; findings to `docs/world/CHECKS.md`.
   Phase 4.1 plans (`docs/world/DUNGEONS.md`): #1-4 drafted (Isdi ring); #5-6 (Chejeumu, Ingouma) and #7-9 (Ihizingo,
   Inggomi, salt caves, salted fields, Omomi, Ibrati tomb, Nombangom catacombs) in progress 2026-11-30 (check
   `docs/world/dungeons/`); then #10-14. 4.2: the user rules each plan's "Rulings wanted"; phase 5 builds after.
2. 3.4 left: street plans for the walked cities other than Zhomelonga wait on kits (PixelLab budget).
3. Python with Pillow: `~/.venvs/worldsim/bin/python`. Don't run `plaingrounds.py`/`grade.py` over the whole w1
   set (world HANDOFF, fault). Full `node --test` takes ≈10 min: run it in the background.
4. Ask the user for a PixelLab budget: city walls (ART.md 17, 200-225).
5. Open rulings and 3.2 calls (pit size, cenotes on woods): `docs/world/HANDOFF.md` "Rulings".

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | 3.8 checks; 4.1 plans; 4.2 rulings. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
