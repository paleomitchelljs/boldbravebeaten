# Melee: open items

Plan: `PLAN.md`. Full text and done items: `archive/docs/HANDOFF-to-2026-11-29.md`; step reports: `archive/docs/melee/reports/`.

## Rulings
- [ ] Review "What survives" table, item by item (`archive/docs/melee/combat-enhancement.md` Part III C).
- [ ] Step F: words tick/action/reaction/beat; beat 14 (not 20); Quick feats a whole tick a rank (`clock.quick` 0.5
  restores old share); leads, overreach 10, moves ≤ 14 ticks, surprise 10.
- [ ] Step 2 (tuning): "most collapses get up" unmet (11/54, AI finishes the down). Rec: keep R3 and finishing, drop target.
- [ ] Step 8: half steps round bonuses away (Quick Thrust II, Quick Hands I/III, mail 0.2). Rec: whole half a rank.
- [ ] Step 9: F1-F13 (`archive/docs/melee/FEATS-AUDIT.md` §8). Key: F1 Toughness, F3 number feats, F5 five capstones, F10 XP, F11 Arcane.
- [ ] XP: full amount whatever party size; content tops out at L20 early. Rec: `xpBase` 200, ×3/size above three (F10).
- [ ] Flanking −2 does nothing measurable; walls behind hold no better. Stronger rule or larger penalty?
- [ ] Body at stamina 0 has no armor (`computeHit unconscious`). Kept; rule if collapses in plate matter.
- [ ] Opportunity strikes ignore walls; two plate Berens time out (no grapple finish). Both need a rule.
- [ ] Aim table "Suggested" (AI `bestAim`) contradicts the columns: follow the table or drop it.
- [ ] R7 caps for level-1 foes?
- [ ] Shield bash breaks bone without its feat? Blank hero? Full padded suit for Cyrus?
- [ ] What "slow" means in play. Narrow places (palace stairs, sewer walks).

## Combat UI (the user, 2026-12-12: "clunky"; Baldur's Gate 3's approach)
- [x] Close in: an action at a target out of reach moves to the cheapest square in this move's reach that reaches it
  (else nearest), queues the action; the fighter's next turn declares it at once, or walks on (4 moves at most). Button
  "Close in, <action>"; a second click on a far target on the map does the same. `src/ui/views/battle.js` `approach`,
  `runQueue`; test `tests/ui-approach.test.js`. Maneuver targets carry `distance`, `range`.
- [ ] Not looked at in a browser. Next clunk to name: the user to list (one-click commit? the tabs and selects?).

## From review step 1
- [ ] Court deaths 0.03 -> 0.08 a fight; scalewards' beak 0 -> 4% of blows (AI weight or rule: unchecked).
- [ ] Tiers flat (tiers.js counts fights lost, not heroes dead).
- [ ] Unarmored duelist v unarmored two-hander 40 -> 0%.
- [ ] Lost limb heals with its wound.
- [ ] Unseen: ✝n map label, "dying n" timeline label.
- [ ] `tests/ui-node.test.js` times out in the cloud container (base too).

## From overhaul steps
- [ ] A: valley deaths 0.53 -> 0.61; wounded survivors 37 -> 8%; hall kicks 21% of blows (AI or rule); half-swording weak
  v plate (H); DEX lost piercing (I). Rec for I: d10 v d10, skill gaps ×½.
- [ ] B: valley deaths -> 0.69 (not flanking); Lorc's legionnaire kills halved; reach and move rings not looked at.
- [ ] C: goblin thrown on own trap walks it safely (one-word fix, `combat.js`); 18-pt deadfall breaks bone through a plate
  helm (crush, G); hall fights 3-6 costlier; trap art wanted (snare, deadfall, turf pit, markers).
- [ ] A and B together: not measured.
- [ ] E: valley clears 15 -> 11; swarm loses at N 3; head share 21-28% (target < ¼); hall kicks 25%; fight tails longer;
  banes land on golems; bosses lost CON padding (tiers not rerun); wound display unseen outside the fake DOM.
- [ ] F: first blow wins 75% of mirrors (target 50-60%; Cyrus 100%); court cleared 28 -> 23; heroes wait winded 39% with a
  blow in reach; arm wounds don't tell; unseen: reaction card, hover, GM table, 10+ foes.
- [ ] D: even-duel target per style, not pooled; does a deliberate wait count as unused clock; AI overvalues Bait and
  Rally (fix before I); valley deaths rise with party size (0.54 -> 0.98); plain duels deal no arrows or bandages.

## From tuning steps
- [ ] Step 9 AI faults: +1 Anticipation makes Beren worse (−6.8); his +1 SPD −9.9 at L3; self-Rally costs Cyrus 11.7; ally
  feats need a party sim of hundreds of runs.
- [ ] Whirlwind: swarm crawl, two-hander mirror; `sim/feats.js --level 10`.
- [ ] Default reaction orders untuned: prompts a fight, `game.orders.drop` 10%. Sim a manual party.
- [ ] End-of-fight account: wounds by attribute, not place.
- [ ] `foresee` omits defender's AP, Living Fortress, Untouchable, Roll With It, wards, displacement, pack bonus, bane
  gear, oils, knockback, later bleeding. Which matter?
- [ ] Longsword swing never chosen. Lethal targets: rec ≤ 0.5 dead a fight plus campaign; drop one-go clears.
- [ ] Content: each dungeon stops at one body (clay golem M 5, red drake, orc emperor); sewer and barracks fights hit the
  cap; desert spectres need magic.
- [ ] Levels come fast (court left at 3.9, hall 2.9).
- [ ] Unmeasured: Rally, Command, To Your Feet, Demoralize, Name the Weakness, Vanish, Feign Death (nobody carries them).
- [ ] Party of 4 clears court less (29 -> 24): heroes wait at the edge.
- [ ] Holding a grapple free at steady state (upkeep 6 = regeneration).
- [ ] SPD wound wins the spear mirror (90%); L1 `knight` beats L8 hero 11%.
- [ ] Two-handed beats sword and shield 61% open, 53% close.
- [ ] Sarnaks and minotaurs: ≈1.8 heroes a fight; minotaur lord a boss only by `apMult`; no crawl.
- [ ] Crawl baseline (seed 4242, step 6): party 3 court 12/30, hall 1, valley 13; campaign 18/12/17 of 20; maze 1, mines 17,
  warrens 1.
- [ ] Golems clay M 5, iron > 6, stone 1.9. Unplaced monsters have no tier.
- [ ] Not simmed: hit-location numbers.

## Rules and AI not built
- [ ] Feats needing rules outside a fight (`auto: false`); Off-hand Dagger, Quick Donning, Swift (audit: delete first two).
- [ ] Capstones: Striker, Fencer, Assassin, Technique, Runner, Charmer, Menace, Wilds.
- [ ] Running off a fight's edge; cover in the AI's footing; companion-choice screen; keywords (bleeding, falls, sap).
- [ ] Hero mode doesn't scale auras, constriction, traps, condition damage.
- [ ] Harm as a list (`archive/docs/melee/history/TODO-FIXES.md` 4). Saves versioned, no migration.
- [ ] Design docs still describe passes, guards, old reach.

## Play notes
- [ ] Reach looks too long (spears 2-4 squares). Re-check scale or how reach is drawn.

## UI
- [ ] Feat tree: skip-tier prerequisite lines run behind cards; phone scrolls sideways.
- [ ] Phone: orders selects cut labels; aim table scrolls; three-defence reaction card hits the top. Headless only.
- [ ] Never clicked in a real browser: body as target, new-game editor, touch, lava, spurts, fires, traps, gm.html
  reaction pop-up, pips, orders overlay.
