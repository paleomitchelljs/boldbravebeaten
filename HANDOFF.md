# Handoff

Last updated at commit: 40b4771c

After every push: update the track `BUILD.md` and `docs/ISSUES.md`, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Before 2026-12-12: `archive/docs/plans-2026-12-12/` (track plans and handoffs),
`archive/docs/HANDOFF-to-2026-11-29.md`.

## Docs
| Doc | What |
|---|---|
| `docs/GOALS.md` | What each track is for; standing rulings |
| `docs/{world,melee,magic}/BUILD.md` | Steps: done, open |
| `docs/ISSUES.md` | Every open item: rulings (U), play (U), fixes (C), not built, tuning |
| `docs/guide/TOOLS.md` | Commands, pipelines |

## Next step
1. ISSUES §3 fixes, in order (C: no ruling needed; F5-F8 done 2026-12-13). Next: F9 (`plaingrounds.py`/`grade.py` vs the
   committed w1 sheets: `assets/wip/w1/README.md` "Fault found"; diff one sheet first), then F10 on. Tick by deleting the row.
2. World BUILD 5.2: the cold rule on defaults (Ice fortress; `OVERWORLD.md` §6), then 5.3 quests on built places.
3. When the user answers: ISSUES §1 rulings (R1 level-8 spell damage first; R33 darkness new), §2 play notes (P8: Drink,
   dark fights unclicked).
4. Art (`docs/world/ART-IMPROVEMENT.md` E, F; the user's budget ≤ 600, stop at balance 479; 175 spent). F4 next:
   mountains are stacked tiers (`ov/mtn-foot`, `mtn-slope`, `mtn-snow`) with peak toppers; wait on the user's look
   (P12), then canyons (`crag`/`cledge`/`csummit` onto the same tiers; their walls are sealed shapes: check Orc Valley
   views), the slope fill made rugged (`rockfill.py`), jungle (`▵`) and desert mountains, then F5 mesa re-roll. Rule (F):
   flat grounds plus decor, clean cut edges, one light (upper left), no mirrored sprites. Then E6, E9, E5.
5. Action grid, lead mode, auto aim, phone pass, compact pane (a tap acts, no odds/Do-it) are built (2026-12-14/15; R28 now asks if `bestAim` is good enough; menu "In a fight", top-bar chip). Wait on P11 (the user plays them),
   then N7's companion AI pass; a real-time driver only if P11 says so.

## Tracks
| Track | Build | State |
|---|---|---|
| World | `docs/world/BUILD.md` | Phases 1-5.1 done; 5.2 cold rule next; 6.5, 6.7 wait on the user |
| Melee | `docs/melee/BUILD.md` | Close in, action bar, lead mode built; step 0 rulings wait on the user |
| Magic | `docs/magic/BUILD.md` | Overhaul, reagents, ranges done; rulings wait (R1-R12) |

Links: world 5.3 = melee 10 re-tune = magic 5.2 loot. Melee 5 (morale, XP, objectives) serves sneaking and talking.

## Links
- Bestiary: https://claude.ai/artifact/DjXewMEZCYKc7miB1rpmU5 (`tools/bestiary.js`).
- World preview: https://claude.ai/artifact/PndLzWQm8YhdDx1c34ev1z (`tools/worldpage.js`).
- PixelLab balance 904 (refill 2026-12-24); ledger `docs/guide/ANIMATION-LEDGER.md`.
