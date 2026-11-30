# Handoff

Last updated at commit: e701cb6b

After every push: tick the track PLAN, update its HANDOFF, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Pre-split list: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Next step
Active track: **World** (`docs/world/PLAN.md`). Phases 1, 2 done; 3.1-3.3, 3.5-3.9, 4.1 done; 3.4 all but walked street plans (2026-11-30).
PixelLab: new budget (the user, 2026-11-30), order and estimate in `docs/guide/PIXELLAB.md` "Open budget". Check in
at 6650. Melee and magic wait unless the user says.

1. PixelLab step 1 done (2026-11-30: 7 walls, 5 kits, jetty; balance 6717). Step 2: animate the sprites the dungeon
   plans and W1 need (plans' "Art" sections; existing figures with missing clips), in a new ledger section
   (`docs/guide/ANIMATION-LEDGER.md`), within budget; check in at 6650 means ask the user for more first. Step 3: list
   sprites for the user to generate. Step 4: animate the White (pull `Vox` first if it exists).
2. 3.4: Isdi, Iitanii laid (2026-11-30). Ask the user: keep their ≈1° site moves or shrink the cities. Then the
   other walked cities in order (Sozhozengo, Edhavab, Insoma, Muulautlu, Ixiumu, Moelra), same method; no spend.
3. 5.0 calendar done (drafts: months, stormy nights, salvage sale; world HANDOFF). Phase 5 builds in `DUNGEONS.md` order. Rulings still open per plan ("Rulings wanted"); cross-plan
   ones ruled (`DUNGEONS.md`). Ask the user per plan before its build.
4. Python with Pillow: `~/.venvs/worldsim/bin/python`. Don't run `plaingrounds.py`/`grade.py` over the whole w1
   set. Full `node --test` ≈10 min: background.

## Tracks
| Track | Plan | Open items | Next |
|---|---|---|---|
| World | `docs/world/PLAN.md` | `docs/world/HANDOFF.md` | PixelLab step 2 (ask budget); 3.4 street plans. |
| Melee | `docs/melee/PLAN.md` | `docs/melee/HANDOFF.md` | Step 0 rulings; then review step 1 leftovers. |
| Magic | `docs/magic/PLAN.md` | `docs/magic/HANDOFF.md` | Step 1 audit. |

Links: world phase 5 = melee 10.2 re-tune = magic 5.2 loot. Melee step 5 (morale, XP, objectives) serves sneaking
and talking.
