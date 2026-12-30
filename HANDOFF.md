# Handoff

Last updated at commit: 01a5ce18

After every push: update the track `BUILD.md` and `docs/ISSUES.md`, set this line, rewrite "Next step". Index:
`docs/guide/FILES.md`. Before 2026-12-12: plans-2026-12-12/ (git history) (track plans and handoffs),
HANDOFF-to-2026-11-29.md (git history).

## Docs
| Doc | What |
|---|---|
| `docs/GOALS.md` | What each track is for; standing rulings |
| `docs/{world,melee,magic}/BUILD.md` | Steps: done, open |
| `docs/ISSUES.md` | Every open item: rulings (U), play (U), fixes (C), not built, tuning |
| `docs/guide/TOOLS.md` | Commands, pipelines |

## Next step
0000. Vox Machina book sprites (a side project, not game art; `assets/voxmachina/README.md`): 8 base characters (75
   generations) and all 27 Book 1 scenes as drafts, redone after the user's first look (55 of 100: plain low-res dwarves, the game's
   ogre, beardless Scanlan, collapsed naga) 2026-12-30. Wait on ISSUES P29 (the user's second look); then the 7 scenes short of their
   brief (listed in that README, about 7 generations), the gear variants (its table; needs a budget), the next book's scenes.
000. Blows (the user, 2026-12-25; ISSUES P25, T10, N10; melee BUILD): merged to main 2026-12-25. Wait on the
   user's play. Then: the AI readies (score a Ready against a foe
   closing), a readied blow shown on the map and timeline, then a tuning pass on `CONFIG.blowModes` (`duels.js`).
00. Voices (the user, 2026-12-26; `docs/world/VOICES.md`, ISSUES D11, P26): merged to main 2026-12-26. The user's first read: people rambled, lines made no sense. Openings are now a short hello (VOICES.md §0, tested), townsfolk's news and stock replies plain. Next, if the user agrees: re-read the written people's longer answers by the same rule (nine on the High Road read clear). No day or
   night inside dungeons (the user, 2026-12-26; `docs/world/CALENDAR.md`): done, validator holds it; Shegambea's pack are
   wolves at any hour, Moon Night dropped (change it in the bible too, where it is at hand); ISSUES F21 (16 people who never
   talk to a new party) waits on the user's ruling; ISSUES N11 (night
   on the overworld: `requires` read on standing monsters, night groups in wandering tables) is free to build. Where the bible
   is at hand, check names and small invented details against it. Then, from the 2026-12-21 review: quest completions
   (peaceful ends for the lake fortress and goblin king, closing scenes for Asmshara, Xalgoz, the Red), in voice.
0c. Info dumps (the user, 2026-12-26; CLAUDE.md Rules): done. Start map, hero blurbs on hover, entry and building lines
   only what is seen, Standing only who is met (`Factions.known`). Wait on P27. New place or building `blurb`: DATA.md.
0. Art revision (`docs/world/ART-REVISION.md`, State; the user 2026-12-26: ≤ 2500, stop at balance 7500, no character or NPC
   sprites; balance 8805): ground, cliffs, all nine plan towns, villages and hamlets done; wait on P28 for the look. Next, free:
   ISSUES F22 (Insoma's barge off the boardwalk; the toll house and the pilgrims' inn as whole pictures with a footprint,
   legend `picture:`), then F12 set by set (`node tools/walls.js`, shots with `tools/artshots-pw.js`), then F11 (a wall-foot
   piece per liquid: may need art, inside the budget).
0a. Notes done 2026-12-20 (`docs/world/NOTES.md` Built): wait on P24 (the user tries the act/read squares and auto move).
0b. The user's review (2026-12-19 overnight run): ISSUES §0 D1-D10, Claude's calls on rulings and defaults (cold rule,
   XP 200 and split, Arvir dropped, Sharjavar and Moelra re-laid, blurbs, §6 levels, 6.7 closed, R22, F17). Each is its own
   commit; revert any not wanted. P19 (cold) and P8's new lines (bobbing, phone tree/orders/reaction card, walk pad,
   fight camera) want a real browser.
1. EQ dungeons (World 6.10, `docs/world/EQ-DUNGEONS.md`): F-EQ3 (drain door, 6) and F-EQ4 (glacier face set, 25 + 2 × 6)
   when credits return 2026-12-24; wait on P18. Re-run a map: `tools/eqmap.py` spec, then `assets/wip/eqdungeons/square.sh`.
2. World BUILD 5.3: quests on the built places (`node tools/flags.js`: set-never-read flags are the hooks; plans'
   "Not built" lists). Cold leftovers: warm food and fire as warmth, cold-resist on monsters (ice_fortress.md).
3. ISSUES §3, C items left: F15 (30 town records: content from the bible), F20 (watch moving water).
   Art fixes F11, F12, F14 fit item 0's budget after the towns.
4. When the user answers: ISSUES §1 rulings (R1 level-8 spell damage first; R33 darkness), §2 play notes (P8, P11).
5. Other art: launch nothing unasked beyond item 0's budget.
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
- PixelLab balance 8600 (2026-12-30); ledger `docs/guide/ANIMATION-LEDGER.md`.
