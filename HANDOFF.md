# Handoff

Last updated at commit: ee72e9fc

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1, 2 done; 3.1-3.3 done (3.2 2026-11-30).
PixelLab budget spent (6952, stop 6918): no generating without a new budget. Melee and magic wait unless the user says.

1. World 3.4, rest (PLAN 3.4 note): (a) visible service doors: draw `enter` squares in the overworld (a door sprite
   or a sign on the building's front; src/ui tilemap), clear clutter behind auto-laid doors (worldgen `makeTown`);
   (b) town records for the menu towns and villages (§3 tiers: inn, shop, temple, trainer; placeholder people per
   citygen `peoples`), `town.record` on each site; (c) walked cities' street plans wait on kits (PixelLab budget).
   Regenerate (`node tools/worldgen.js assets/world/w1-layout.yaml`), `node tools/joins.js`, `node tools/bundle.js`;
   republish the preview (`--json`, `tools/worldpage.js`, PLAN 1.11 link). Screenshots: `tools/shot.sh` (port 8765
   may be taken: copy to a free port).
2. Then 3.5 (starts), 3.5a, 3.6, 3.7 (encounters: read `Explore.levelAt`), 3.8, 3.9.
3. Python with Pillow: `~/.venvs/worldsim/bin/python`. Don't run `plaingrounds.py`/`grade.py` over the whole w1
   set (world HANDOFF, fault). Full `node --test` takes ≈10 min: run it in the background.
4. Ask the user for a PixelLab budget: city walls (ART.md 17, 200-225).
5. Open rulings and 3.2 calls (pit size, cenotes on woods): `docs/world/HANDOFF.md` "Rulings".

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | 3.4 settlements as overworld clusters. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
