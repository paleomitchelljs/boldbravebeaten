# Handoff

Last updated at commit: b0611153

**First, every session:** `git fetch`; if `origin/main` is ahead, merge it before any work (cloud and local sessions share `main`). Push at
the end; if the push fails, tell the user in the first line of the reply.

After every push: update the track `BUILD.md` and `docs/ISSUES.md`, set this line, rewrite "Next step". Index: `docs/guide/FILES.md`.

## Docs
| Doc | What |
|---|---|
| `docs/GOALS.md` | What each track is for; standing rulings |
| `docs/{world,melee,magic}/BUILD.md` | Steps: done, open |
| `docs/ISSUES.md` | Every open item: rulings (U), play (U), fixes (C), not built, tuning |
| `docs/world/ART-PLAN.md` | The one art plan |
| `docs/world/VOICES.md` | How people talk; read before writing dialogue (with memory `writing_style.md`) |
| `docs/guide/TOOLS.md` | Commands, pipelines |

## Next step (in order; none waits on the user)
1. Art (`docs/world/ART-PLAN.md` §4; 1305 of the 2500 left, but the stop at balance 7500 leaves 960): ice doors and the drain (ISSUES F-EQ4, F-EQ3), F22, then
   F12 set by set, F11.
2. Night on the overworld (ISSUES N11, free): `requires` read on standing monsters, night groups in the wandering tables.
3. World BUILD 5.3: quests on the built places (`node tools/flags.js`: set-never-read flags are the hooks; plans' "Not built" lists). With it,
   from the 2026-12-21 review, in voice: quest completions (peaceful ends for the lake fortress and the goblin king, closing scenes for
   Asmshara, Xalgoz, the Red).
4. Cold leftovers: warm food and fire as warmth, cold-resist on monsters (`dungeons/ice_fortress.md`).
5. Place the ogre, trolls and hill giants (ISSUES N12): by region and tier, in the hills and mountains first.
6. ISSUES §3: F23 (README), F24, F15 (30 town records, content from the bible), F20 (watch moving water).
7. The bible (local) to match rulings of 2026-12-26: Moon Night dropped; no day or night in dungeons (`dungeons_dead.md`, `part4.md`,
   `art_raw.md`). Ask before editing it: it has no git history.

## Waits on the user
| What | ISSUES | Then |
|---|---|---|
| Towns, villages, ground, broad light and dark: walk them | P28 | `ART-PLAN.md` §4 from 5 on |
| Art: master palette over the ground (re-shoot first) | R50 | |
| Vox Machina book (side project; scenes and text stay out of this public repo, `assets/voxmachina/README.md`) | P29 | gear variants |
| Three new heroes, New Game only: Kalazar Kavachi (rogue), Ishicktisha (barbarian), Krishina (ranger) | P30 | tuning when the user asks |
| Voices: read a few in play | P26, D11 | the longer answers of the people not yet re-read |
| Entry lines and Standing | P27 | |
| Blows: Thrust, Swing, Quick, Powerful, Ready | P25 | the AI readies; a readied blow on the map and timeline; tune `CONFIG.blowModes` (T10, N10) |
| Notes, signs, auto move, crossing zones | P24, P2 | |
| Claude's calls of 2026-12-19, each its own commit | §0 D1-D10, P19, P8 | |
| EQ dungeons | P18 | |
| Fight modes (single character, turn), action bar | P11, P21 | pace; a bar outside fights; companion AI (N7) |
| Region plan, tiers, zones | P22, P23, P16 | oasis strips, lava pools |
| Rulings: R1 (level-8 spell damage) first, then R33 (darkness) | §1 | |

## Tracks
| Track | Build | State |
|---|---|---|
| World | `docs/world/BUILD.md` | Phases 1-5.2 done; art 6.11 doing; 5.3 quests next; 6.5, 6.9, 6.10 wait on the user |
| Melee | `docs/melee/BUILD.md` | Blows, action bar, fight modes built; step 0 rulings wait on the user |
| Magic | `docs/magic/BUILD.md` | Overhaul, reagents, ranges done; rulings wait (R1-R12) |

Links: world 5.3 = melee 10 re-tune = magic 5.2 loot. Melee 5 (morale, XP, objectives) serves sneaking and talking.

## Links
- Bestiary: https://claude.ai/artifact/DjXewMEZCYKc7miB1rpmU5 (`tools/bestiary.js`).
- Zone book (EQ dungeons): https://claude.ai/artifact/6gHnbbdg7u5YwVFRqp47m5 (`tools/zonebook.js notes/zonebook/book.js notes/zonebook/shots out.html`).
- Action bar mockup (the draft, now built): https://claude.ai/artifact/JnvPyJcoAHt4UGyH6zxbka (source `assets/wip/actionbar/action-bar.html`; `docs/melee/ACTION-BAR.md`).
- World preview: https://claude.ai/artifact/PndLzWQm8YhdDx1c34ev1z (`tools/worldpage.js`; older than the 2026-12-26 towns).
- Art pilot review (2026-12-23, on the old ground: out of date): https://claude.ai/artifact/Mspr17iCB7WHVPvLJHsaea.
- PixelLab balance 8460 (2026-12-30; refill 2027-01-24); ledger `docs/guide/ANIMATION-LEDGER.md`.
