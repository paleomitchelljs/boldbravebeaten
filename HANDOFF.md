# Handoff

Last updated at commit: 274161c2

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1, 2 done; 3.1-3.3, 3.5 done; 3.4 all but walked street plans (2026-11-30).
PixelLab budget spent (6952, stop 6918): no generating without a new budget. Melee and magic wait unless the user says.

1. World 3.5a (rename ids per D9; agent run 2026-11-30: check `git log` for "3.5a"); then 3.6 followers' homes
   (OVERWORLD §8; also move presets/recruits out of Karvar: world HANDOFF "Starts"), 3.7 encounters by region and
   tier (read `Explore.levelAt`), 3.8 checks and screenshots, 3.9 METHOD and gaps.
2. 3.4 left: street plans for the walked cities other than Zhomelonga wait on kits (PixelLab budget).
3. Python with Pillow: `~/.venvs/worldsim/bin/python`. Don't run `plaingrounds.py`/`grade.py` over the whole w1
   set (world HANDOFF, fault). Full `node --test` takes ≈10 min: run it in the background.
4. Ask the user for a PixelLab budget: city walls (ART.md 17, 200-225).
5. Open rulings and 3.2 calls (pit size, cenotes on woods): `docs/world/HANDOFF.md` "Rulings".

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | 3.5a ids; 3.6 followers. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
