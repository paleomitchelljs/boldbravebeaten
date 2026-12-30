# Melee build

Goals: `docs/GOALS.md` "Melee". Open items: `docs/ISSUES.md`. Sources: OVERHAUL.md (git history) (A-K),
combat-enhancement.md (git history) (review; Part III "What survives"), FEATS-AUDIT.md (git history)
(F1-F13). Reports: melee/reports/ (git history).

Each step: one branch, one report, PROVISIONAL numbers with `sim/FINDINGS.md` evidence, tests and validate pass, AI
taught the new choice.

## Done
| Step | When |
|---|---|
| Overhaul D sims; A contest and locations; B space; C traps; E wounds; F clock | 2026-11-15/16 |
| Review step 1: mortal/destroyed, dying clock, paralysis gaps, big fists | 2026-11-29 |
| Battle view (the user, 2026-12-18): turn card and the top-bar chip show names only (no "they act", no "You:"); camera on the player's hero, fixed where panned until ◎ (no jump to whoever acts) | 2026-12-18 |
| Combat UI: Close in (an action at a far target queues the move) | 2026-12-12 |
| Combat UI: action bar (8 fixed buttons, 1-8, second press does it; target strip, Tab; aim folded); lead mode (`settings.command`, `Battle.lead`; Q, timeline, Take over); no aim picker (hero blows take `bestAim`) | 2026-12-14 |
| Combat UI, phone pass: two-column pane (actions left), wound bars on map and timeline, short wound chip, prone figures lie + Stand up preselected and kept as a button (U), green heal popups, pane keeps its scroll | 2026-12-15 |
| Compact pane: weapon chips at top, target strip, 2-column action grid (a tap does it; ▸ opens a list), no odds, armor or Do-it button; pane ≤46vh on a phone | 2026-12-15 |
| Autopilot (one hero the player's, the rest the AI's; per-hero toggles): replaced 2026-12-30 by the two modes | 2026-12-15 |
| Action bar (`ACTION-BAR.md`, A1-A8): 10 symbol slots a hero (blows, actions, spells, drinks, lists, Move), context slot (U), palette by right-click / long-press and the sheet's Bar tab, presets Default / Classic / Empty, Words setting; spells by element, school, shape, tier | 2026-12-19 |
| Blows (the user): Thrust and Swing × Quick / plain / Powerful (`CONFIG.blowModes`; power motion gone, two-handed is the grip), Ready (a blow set for the first foe into reach, till the next beat), pane: toggles, fixed row (Thrust, Swing, Shoot, Cast, Move, Ready, context), the hero's slots under More; `tests/blows.test.js` | 2026-12-25 |
| Modes (the user), Menu > Play > Fights: Single character (default; `settings.mode`, `settings.lead`; Q, timeline, Reaction orders > Play) and Turn mode (`Battle.turnMode`, `manual`). Single: others act in real time (`playOn`, `rules.yaml` `game.realtime`), no turn card, the pane stays on the hero, dimmed. Turn: turn card and pauses kept, camera on the hero up. Any overlay stops the clock. Companions the AI's in both | 2026-12-30 |
| AI choice 5× faster, same decisions (path search bounded, armor and reach reckoned once) | 2026-12-30 |

## Open (in order; step 0 waits on the user)
| # | Step | Sims |
|---|---|---|
| 0 | Rulings: ISSUES "Melee rulings" | |
| 1 | Finish review step 1: §18 quiet phase bounded; §20 fresh CON roll per blow on a held body; scalewards' beak (AI mortal term 0); tiers count heroes dead | `crawl.js temple_court` |
| 2 | Armor's answers: gaps in plate, plate resists swords, half-swording; STR-ratio grappling; skill in the margin only v unaware-but-standing | `duels.js` knight mirror, brawler, duelist |
| 3 | Plate costs (helm penalty, weight on legs); giant blow as lead with a way under | `styles.js`, `arena.js` open v choke |
| 4 | Damage by role: each kind best on its ground; no afterblow, no thrust lead | `duels.js` cut v thrust (first blow 50-60%) |
| 5 | Attributes, skills, morale: diminishing skill edge (d10 v d10, gaps x½), one skill per defence; morale, yield, XP for the obstacle | `swarm.js`, `duels.js --mirror`, crawl |
| 6 | Cover: soft cover from bodies, friendly fire adjacent only (with magic) | `party-arena.js` |
| 7 | Vigor narrowed, one stamina penalty; shield half of locations (experimental) | `locations.js` |
| 8 | Guards and Vor (experimental): duel-only prototype on `gm.html`; go or no go | `guards.js` |
| 9 | Feats: apply F1-F13 | `feats.js` L3, L10 |
| 10 | Step K housekeeping; design docs to rules as built; re-tune on the new world (tiers per encounter, `crawl.js --campaign` per dungeon) | |
