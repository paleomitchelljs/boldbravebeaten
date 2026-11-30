# Handoff

Last updated at commit: be66e47e

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1, 2 done (2.3 ticks when laid); 3.1, 3.3 done 2026-11-29.
PixelLab budget spent (6952, stop 6918): no generating without a new budget. Melee and magic wait unless the user says.

1. World 3.2 in `tools/worldgen.js`: `homes: [isdi, zhomelonga, iitanii]` (levels from the nearest start, OVERWORLD
   §6, door pockets); `keep:` and `overlays:` (§9); lay the §5 classes: thorn, snow + frost trees above the Frost
   Line (the old gorge, bz_7_7), ice, dunes, salt (salted fields stamp), cenote and sinkhole bands; wire the sea set.
   Rule barge as a road kind or ask. Regenerate (`node tools/worldgen.js assets/world/w1-layout.yaml`), `node
   tools/joins.js`, `node tools/bundle.js`; republish the preview (`tools/worldpage.js`, PLAN 1.11 link). Tick 2.3.
   Check the land against the bible's GIS maps (`notes/bible/gis/out/W1_*.png`): the land gives way, not the sites.
2. Then 3.4 (settlements: citygen lays kit buildings into the overworld; retire the five `C` doors and `*_city`
   maps), 3.5 onward.
3. Python with Pillow: `~/.venvs/worldsim/bin/python`. Don't run `plaingrounds.py`/`grade.py` over the whole w1
   set (world HANDOFF, fault). Full `node --test` takes ≈10 min: run it in the background.
4. Ask the user for a PixelLab budget: city walls (ART.md 17, 200-225). Joins need none (0 wrong corners after 3.1).
5. Open rulings: `docs/world/HANDOFF.md` "Rulings".

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | 3.2 worldgen: homes, keep slots, new terrain. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
