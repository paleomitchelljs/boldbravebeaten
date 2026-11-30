# Handoff

Last updated at commit: b298c583

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1, 2 done (2.3 ticks when laid). PixelLab budget spent
(6952, stop 6918): no generating without a new budget. Melee and magic wait unless the user says.

1. World 3.1: rewrite `assets/world/w1-layout.yaml` to `docs/world/OVERWORLD.md` §2 (register), §4 (roads), §7
   (entrances); retire old sites; set `grid.size: 64`, `terrain.streams.strahler: 3` (§1a) and apply its nudges.
   Use the new props: `city_<name>` for walked cities, `entry_<name>` for doors, `hu_ fr_ lz_ sa_` gates per §3 kit.
   Run `node tools/worldgen.js assets/world/w1-layout.yaml`, then `node tools/joins.js` (recheck joins, ART.md 11),
   save-version bump. Republish the preview (`tools/worldpage.js`, PLAN 1.11 link).
2. Then 3.2 (worldgen lays thorn, snow, glacier, glass, ice, dunes, `cenote`; sea set), 3.3 onward.
3. Python with Pillow: `~/.venvs/worldsim/bin/python`. Don't run `plaingrounds.py`/`grade.py` over the whole w1
   set (world HANDOFF, fault).
   Add Nambawia (ruled). Give each city site its own wall terrain (default `fort`; ART.md 17, ruled 2026-11-29).
   Settlements (ruled 2026-11-29): open clusters walked on the overworld, no town maps, no city pictures
   (`CLAUDE.md`, OVERWORLD §3, PLAN 3.4). Size each site's stamp for real streets.
4. Ask the user for a PixelLab budget: city walls (ART.md 17, 200-225), Zhomelonga outside (18, 10), joins (11).
5. Open rulings: `docs/world/HANDOFF.md` "Rulings".

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | 3.1 layout to the register (art budget spent). |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
