# Handoff

Last updated at commit: 8b81092f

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
4. Art: ON HOLD (the user, 2026-12-15) until the user's new art guidelines land; launch nothing. Mountain rules are in (slope / ledge / taper,
   Standards "Mountains"); fold the rest into `ART-IMPROVEMENT.md` Standards (rewritten 2026-12-15: biasing prompt strings dropped, open questions listed) and
   resume F4 (stacked mountain tiers `ov/mtn-foot`, `mtn-slope`, `mtn-snow`: canyons, rugged slope fill, jungle and
   desert mountains), F5, E6, E9, E5. Budget ≤ 600, stop at balance 479; 175 spent.
5. Action grid, autopilot (replaced lead mode 2026-12-15: one hero the player's by default, the rest on autopilot,
   toggle per hero; `settings.manual`, `Battle.manual`), auto aim, phone pass, compact pane are built. Wait on P11 (the
   user plays them), then N7's companion AI pass; a real-time driver only if P11 says so.
6. Tiling fixes of 2026-12-15 (ISSUES P13) wait on the user's look. Uncommitted granite crag WIP (`ov/granite-cliff*`,
   `data/tilesets.yaml` crag/cledge/csummit lines, `assets/wip/w1/ids.txt`) is not mine to commit: ask the user; if kept,
   run `tools/cutclean.py art/worldtiles/w1/ov/granite-cliff-cut.png` and shoot bz_9_5 28,26.

## Tracks
| Track | Build | State |
|---|---|---|
| World | `docs/world/BUILD.md` | Phases 1-5.1 done; 5.2 cold rule next; 6.5, 6.7 wait on the user |
| Melee | `docs/melee/BUILD.md` | Close in, action bar, autopilot built; step 0 rulings wait on the user |
| Magic | `docs/magic/BUILD.md` | Overhaul, reagents, ranges done; rulings wait (R1-R12) |

Links: world 5.3 = melee 10 re-tune = magic 5.2 loot. Melee 5 (morale, XP, objectives) serves sneaking and talking.

## Links
- Bestiary: https://claude.ai/artifact/DjXewMEZCYKc7miB1rpmU5 (`tools/bestiary.js`).
- World preview: https://claude.ai/artifact/PndLzWQm8YhdDx1c34ev1z (`tools/worldpage.js`).
- PixelLab balance 904 (refill 2026-12-24); ledger `docs/guide/ANIMATION-LEDGER.md`.
