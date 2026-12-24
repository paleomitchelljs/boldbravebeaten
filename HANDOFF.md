# Handoff

Last updated at commit: 89289c4c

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
00. Dialogue: voice pass on `data/npcs.yaml` done 2026-12-21 (ISSUES D11); wait on the user's read of the guide
   (`node tools/questguide.js`, then lualatex twice). Then, from the same review: quest completions (peaceful ends for
   the lake fortress and goblin king, closing scenes for Asmshara, Xalgoz, the Red), blurbs, town placeholders.
0. Art (`docs/world/ART-PLAN.md`): free work done 2026-12-23 (R1 cut sheets, R3 variation, W2 T5, W3 knolls, H5 roof
   fade, artbuild, artqa; pilots R2 `compose` and B2 palette). Wait on the user's look at the review page (link below):
   X2 (keep R1 + R3, or turn on `compose`), X7 (palette). Then paid phases after the 2026-12-24 refill (G by X2, H, P);
   caps from the plan's estimates. Open free: stump rule for terrace-edge fragments (artqa raised 392), the bz_7_8 view
   that hangs headless with `macro` on (ISSUES), W3 rounded outlines, W4 props. No figure remakes without the user.
0a. Notes done 2026-12-20 (`docs/world/NOTES.md` Built): wait on P24 (the user tries the act/read squares and auto move).
0b. The user's review0b. The user's review (2026-12-19 overnight run): ISSUES §0 D1-D10, Claude's calls on rulings and defaults (cold rule,
   XP 200 and split, Arvir dropped, Sharjavar and Moelra re-laid, blurbs, §6 levels, 6.7 closed, R22, F17). Each is its own
   commit; revert any not wanted. P19 (cold) and P8's new lines (bobbing, phone tree/orders/reaction card, walk pad,
   fight camera) want a real browser.
1. EQ dungeons (World 6.10, `docs/world/EQ-DUNGEONS.md`): F-EQ3 (drain door, 6) and F-EQ4 (glacier face set, 25 + 2 × 6)
   when credits return 2026-12-24; wait on P18. Re-run a map: `tools/eqmap.py` spec, then `assets/wip/eqdungeons/square.sh`.
2. World BUILD 5.3: quests on the built places (`node tools/flags.js`: set-never-read flags are the hooks; plans'
   "Not built" lists). Cold leftovers: warm food and fire as warmth, cold-resist on monsters (ice_fortress.md).
3. ISSUES §3, C items left: F15 (30 town records: content from the bible), F20 (watch moving water).
   Art fixes F10-F12, F14 wait on the art hold.
4. When the user answers: ISSUES §1 rulings (R1 level-8 spell damage first; R33 darkness), §2 play notes (P8, P11).
5. Art: ON HOLD (the user, 2026-12-15) until the new art guidelines land; launch nothing unasked. 284 of the 500 zone
   credits kept for re-rolls after P16.
6. Action grid, autopilot, auto aim, phone pass, compact pane built: wait on P11, then N7's companion AI pass.
7. Action bar built 2026-12-19 (`docs/melee/ACTION-BAR.md`): wait on P21 (the user plays it); then A8 (a bar outside fights).
8. Worldgen has the region plan and tiers (2026-12-19; `plan:`, `tiers:` in `w1-layout.yaml`): wait on P22, P23 (`tools/bigshot.sh` for wide views); then oasis strips, lava pools. Player-facing text follows the writing style (memory writing_style.md; applied 2026-12-19).

## Tracks
| Track | Build | State |
|---|---|---|
| World | `docs/world/BUILD.md` | Phases 1-5.2 done (cold 2026-12-19); 5.3 quests next; 6.5, 6.9, 6.10 wait on the user |
| Melee | `docs/melee/BUILD.md` | Close in, action bar, autopilot built; step 0 rulings wait on the user |
| Magic | `docs/magic/BUILD.md` | Overhaul, reagents, ranges done; rulings wait (R1-R12) |

Links: world 5.3 = melee 10 re-tune = magic 5.2 loot. Melee 5 (morale, XP, objectives) serves sneaking and talking.

## Links
- Bestiary: https://claude.ai/artifact/DjXewMEZCYKc7miB1rpmU5 (`tools/bestiary.js`).
- Zone book (EQ dungeons): https://claude.ai/artifact/6gHnbbdg7u5YwVFRqp47m5 (`tools/zonebook.js notes/zonebook/book.js notes/zonebook/shots out.html`).
- Action bar mockup (the draft, now built): https://claude.ai/artifact/JnvPyJcoAHt4UGyH6zxbka (source `assets/wip/actionbar/action-bar.html`; `docs/melee/ACTION-BAR.md`).
- World preview: https://claude.ai/artifact/PndLzWQm8YhdDx1c34ev1z (`tools/worldpage.js`).
- Art pilot review (2026-12-23): https://claude.ai/artifact/Mspr17iCB7WHVPvLJHsaea (`assets/wip/artplan/page.py`; shots local).
- PixelLab balance 904 (refill 2026-12-24); ledger `docs/guide/ANIMATION-LEDGER.md`.
