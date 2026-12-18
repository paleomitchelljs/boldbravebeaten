# Handoff

Last updated at commit: c5cc7d21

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
0. EQ dungeons (the user, 2026-12-17; `docs/world/EQ-DUNGEONS.md`, World BUILD 6.10): 16 places redrawn after seven EQ zones (Permafrost → Ice fortress 2026-12-18),
   5 new tilesets + Sol regrade, 91 props, ten quests (7 zone, 3 linking), zone book (Links); doors built
   into landmarks on the open world, painted into their ground (12 decals); open: ISSUES F-EQ2-F-EQ4 (scatter on decals,
   the drain, the ice doors need a glacier face), all waiting on the 2026-12-24 refill; diary notes replaced (rule in EQ-DUNGEONS.md "Clues"). Wait on the user's look (P18).
   Open: the user's sprite ruling for monster cards. Re-run a
   map: `tools/eqmap.py` spec, then `assets/wip/eqdungeons/square.sh`. PixelLab left for re-rolls: see PIXELLAB.md.
1. ISSUES §3 fixes, in order (C: no ruling needed; F5-F8 done 2026-12-13). Next: F9 (`plaingrounds.py`/`grade.py` vs the
   committed w1 sheets: `assets/wip/w1/README.md` "Fault found"; diff one sheet first), then F10 on. Tick by deleting the row.
2. World BUILD 5.2: the cold rule on defaults (Ice fortress; `OVERWORLD.md` §6), then 5.3 quests on built places.
3. When the user answers: ISSUES §1 rulings (R1 level-8 spell damage first; R33 darkness new), §2 play notes (P8: Drink,
   dark fights unclicked).
4. Art: ON HOLD (the user, 2026-12-15) until the user's new art guidelines land; launch nothing unasked. 2026-12-16 the user
   asked for granite mountains (the draft `ov/granite-cliff.png` on every tier; tops bare rock): done, 50 spent (P14).
   The F4 stacked tiers (`ov/mtn-foot`, `mtn-slope`, `mtn-snow`, massif sprites) are retired from w1. 2026-12-16 zones
   (`docs/world/ZONES.md`, ≤ 500): 23 EQ zones as worldgen bands, canopies walkable, 6 grounds, 40 props; 216 spent,
   balance 528; 284 of the 500 kept for re-rolls after the user's look (P16). Nothing else unasked.
5. Action grid, autopilot (replaced lead mode 2026-12-15: one hero the player's by default, the rest on autopilot,
   toggle per hero; `settings.manual`, `Battle.manual`), auto aim, phone pass, compact pane are built. Wait on P11 (the
   user plays them), then N7's companion AI pass; a real-time driver only if P11 says so.
6. Wait on the user's look: ISSUES P2 (edge walk, 2026-12-16 fix), P13 (tiling), P14 (granite mountains, rock top), P15 (editors: `node tools/editor.js`), P16 (zones: `assets/wip/zones/ab-*.jpg`). P17 (region names, 2026-12-16: English shown, native and short beside; rule in the layout's `slots` comment and bible `drafts/lexicon.md` "Region names"; renames go in `assets/world/w1-layout.yaml` then worldgen).

## Tracks
| Track | Build | State |
|---|---|---|
| World | `docs/world/BUILD.md` | Phases 1-5.1 done; 5.2 cold rule next; 6.5, 6.7, 6.9 wait on the user |
| Melee | `docs/melee/BUILD.md` | Close in, action bar, autopilot built; step 0 rulings wait on the user |
| Magic | `docs/magic/BUILD.md` | Overhaul, reagents, ranges done; rulings wait (R1-R12) |

Links: world 5.3 = melee 10 re-tune = magic 5.2 loot. Melee 5 (morale, XP, objectives) serves sneaking and talking.

## Links
- Bestiary: https://claude.ai/artifact/DjXewMEZCYKc7miB1rpmU5 (`tools/bestiary.js`).
- Zone book (EQ dungeons): https://claude.ai/artifact/6gHnbbdg7u5YwVFRqp47m5 (`tools/zonebook.js notes/zonebook/book.js notes/zonebook/shots out.html`).
- World preview: https://claude.ai/artifact/PndLzWQm8YhdDx1c34ev1z (`tools/worldpage.js`).
- PixelLab balance 904 (refill 2026-12-24); ledger `docs/guide/ANIMATION-LEDGER.md`.
