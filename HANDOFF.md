# Handoff

Last updated at commit: 00a94cc3

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phase 1 done; 2.1 done. Melee and magic wait unless the user says.

1. Blocked on rulings (ask the user; list in `docs/world/HANDOFF.md` "Rulings"):
   - 2.2 PixelLab budget: A 260, A+B 510, all 745 (`docs/world/ART.md`). Record in `docs/guide/PIXELLAB.md`.
   - Followers A-D (`OVERWORLD.md` §8), Inggomi near Iitanii (§6), gnomes and fauna (`AUDIT.md`).
2. With a budget: 2.3-2.6 in priority order (A first: Isdi ring).
3. Without one, phase 3 can start on stand-in art: 3.1 `w1-layout.yaml` from `OVERWORLD.md` §2-§7 with
   `grid.size: 64`, `streams.strahler: 3` (§1a); then 3.2. Preview: `node tools/worldpage.js` and republish
   https://claude.ai/artifact/PndLzWQm8YhdDx1c34ev1z.

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | 2.2 budget ruling; else 3.1. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
