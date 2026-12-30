# Issues

Every open item, all tracks (audit 2026-12-12; replaces the track HANDOFFs, archived in
plans-2026-12-12/ (git history)). Close an item by deleting it; note the fix in the commit.

Who: **U** the user (ruling, play, art they make), **C** Claude (no ruling needed). Size: S small, M medium, L large.

## 0. Claude's calls, 2026-12-19 (review; revert by commit)
| # | Call | Where |
|---|---|---|
| D1 | Cold rule (World 5.2) on the plan's default: place or ground `cold`, less warmth (fur cloak, hood, mittens 1 each, at Tsitnii; padding 1; mail/plate −1), adds 1/16 fresh stamina an hour a point to weariness. Never a wound, no recovery ticks. Ice warrens, court 2; Hold 1; snow, ice, snowy pines 1. Hood takes the head slot (no helm) | rules.yaml `game.cold`, `tests/cold.test.js` |
| D2 | R48: Arvir is not in the bible (a sprite name there): `arvir_bargain`, `arvir_npc`, his two "A man named Arvir?" topics dropped; the lair flag is now `throat_reached` | npcs, quests, places |
| D3 | R46: worldgen's walked distance wins over §6's grid count: bz_4_9 open level 4, bz_7_1 3 in the table | `OVERWORLD.md` §6 |
| D4 | F13: Moelra's Strand rows 25/29/33 → 23/28/33 (a shanty needs 5 rows; two rows were dropped), so citygen re-rolled Moelra's placeholder citizen names. Sharjavar's six big kit buildings (inn, hall 6 wide; Assay 4) swapped for 3-wide houses and the tower, five rows apart; the stamp 16 → 20 rows | layout `sharjavar` |
| D5 | F15: Muawea and Iitanii blurbs rewritten to the bible (Hill-Port under the Hegemony; the oldest city on its rubble, the skull, the Yard); the three start blurbs two lines each from the bible (Isdi had a prince; Barjiy has a king) | places, start |
| D6 | R41: inner exits stay `sprite: none` until the art hold lifts. R43: World 6.7 closed (the art hold supersedes) | world BUILD |
| D7 | F9: not fixable as asked (the committed plain sheets are post-grade and post-tone; 7 sources retired). Both tools made safe by default instead (TOOLS.md); `graded.json` not rebaselined (187 sheets would grade: `grade.py --baseline` when you agree) | `assets/wip/w1/README.md` |
| D8 | R25 on its Rec: `xpBase` 60 → 200; a party above three splits XP (each 3 ÷ size). Hall → warrens: L3.0 → L2.0 coming in (FINDINGS "XP base 200") | rules.yaml, `World.grantXP` |
| D9 | R22 on its Rec: the "most get up" collapse target dropped; R3 and finishing kept | — |
| D10 | F17 closed as stale: title, creation, parley, pack, journal and standing already draw in the pixel theme (headless shots 2026-12-19); left over: parley's person card is flat beside the bevelled panels. Name anything else in P20 | — |
| D11 | Voices (the user, 2026-12-26; replaces the 2026-12-21 pass): all 131 written people, the townsfolk and every blurb rewritten (`docs/world/VOICES.md`). Ids, gates, flags unchanged. Written without the bible or `writing_style.md` (both local): small details in rumours, looks and blurbs are free to change. Venril always in the Green Hall (the user, 2026-12-26); not under `ntaba` on his card. `look` now shown on the parley card | npcs, voices, cities, places |

## 1. Rulings wanted (U)
### Magic
| # | Item | Ref |
|---|---|---|
| R1 | Level-8 spell damage: archers still win 100% at L8 (a broadhead to the head v a burn wound 1). Bolt magnitude by level or Arcane, or aimed spell bolts? | FINDINGS "Spell range" |
| R2 | Reagent traits: the table, once a prep, charges and monsters without | `magic/OVERHAUL.md` "Reagents" |
| R3 | Overhaul defaults M3-M8 (marked **D** in OVERHAUL; "Unsure" list): preps on their maker, 2 of each spell at start, Channel pours stamina, Overchannel 2 harm a tier, backlash v tier x2; Quick Prep and Thrift 2 ranks from novice; monster preps I 3, II 2, III-IV 1; pouch 25%; book drops; forms x2; charges never return; laid magic a day; Bind Item 10x and a gem | `magic/OVERHAUL.md` |
| R4 | Supply: no moderates from foes in tier I-II places (but the sewer); gems scarce. Moderates in early purses, or tier II a market spell? | FINDINGS "Magic M9" |
| R5 | Arcane worth ~0 a rank in a fight (a pure unlock of seven trees): a fight number, split the unlocks, or leave? | FINDINGS "Magic F11" |
| R6 | Spawnee (sword + buckler) casts nothing before Battle Casting (L8): plan order, or a hand freed to cast? | |
| R7 | Healer v archer: an archer in the slot clears more at L1, equal at L5; after-fight call-back ~never fires. Give Heal more? | FINDINGS "Magic 3.3" |
| R8 | Healing: Heal and Lifegift prevent death and restore CON (the user, 2026-11-11). Now 1 CON, rest stamina: how much? | `CONFIG.magic.heal` |
| R9 | karvar_shrines ghosts: 40-beat stalemate every crawl (weapons can't hurt them; Drain Life not cast at them). By design or AI gap? | |
| R10 | Mage wins every pair fight L1-L8 on 8-9 of 13 preps, limited by the day: fine? | FINDINGS "Magic 2.2-2.3" |
| R11 | Bolts undodgeable; unbound summons a third side; Wall of fire back; Lantern raises only friends | |
| R12 | Lost with the words: free modifiers (Far, Long, Strong, Wide), area wither, Summon + Bind. Back as spells or school feats? | |

### Melee
| # | Item | Ref |
|---|---|---|
| R20 | "What survives" table, item by item | combat-enhancement.md (git history) III C |
| R21 | Step F: words; beat 14; Quick feats a tick a rank; leads, overreach 10, moves ≤ 14 ticks, surprise 10 | |
| R23 | Half steps round bonuses away (Quick Thrust II, Quick Hands I/III, mail 0.2). Rec: a whole half a rank | |
| R24 | Feats F1-F13 (F1 Toughness, F3 number feats, F5 capstones, F10 XP, F11 Arcane) | FEATS-AUDIT.md (git history) §8 |
| R26 | Flanking −2 does nothing measurable; walls behind no help. Stronger rule? | |
| R27 | Opportunity strikes ignore walls; two plate Berens time out (no grapple finish) | |
| R28 | Heroes no longer pick an aim (2026-12-14): every hero blow takes `bestAim`. Is `bestAim` good enough to be the only aim (it once contradicted the aim table's columns)? Drop aiming from the rules too? | |
| R29 | Small: body at stamina 0 has no armor (kept); R7 caps for L1 foes; shield bash breaks bone without its feat; blank hero; padded suit for Cyrus; lost limb heals with its wound; what "slow" means; narrow places | |
| R30 | Lethal target: ≤ 0.5 dead a fight plus campaign; drop one-go clears? | |
| R31 | Reach looks too long (spears 2-4 squares): scale or drawing? | |
| R33 | Fights in the dark (F8): which monsters see in the dark (`traits.darksight`, none yet); foes carrying lights; one torch for the party or one each (now each) | FINDINGS "F8" |
| R32 | Depth terrain and drowning (Ingouma, Chejeumu C3); ice `slip` terrain | dungeon plans |

### World and art
| # | Item | Ref |
|---|---|---|
| R40 | Moelra's Clean Wall face (Emagrip civic kit, corrugated white): re-roll the kit or another kit | ART-IMPROVEMENT "Playtest bugs" |
| R42 | 6.5 sprites rows 3-4 (unique bosses ~300, large/non-humanoid ~150-200) and the stock figures: rank and budget | SPRITES.md, bestiary |
| R44 | Hero art? `warrior-woman`, `hooded-knight`, `hooded-thief`, `thief`, `spellblade`, `wolfpack-bandit` | SPRITES.md |
| R45 | Bible: Benijim read as Beitjiir; "Naarar salt flats" not in the bible; Odem Sarm, Kasra Bet name collisions; Ingouma names v lexicon; second audit | `notes/bible/QUEUE.md` |
| R47 | Exeomo: mine's groups back after testing? Hall's side duct a way in? | |
| R49 | Quest booklets (`notes/questbooks/`, 3 PDFs): review | |

## 2. Play and look (U)
| # | Item |
|---|---|
| P1 | Close in (combat): feel it; name the next clunk (one-click commit? tabs and selects?) |
| P11 | Action bar and autopilot (2026-12-14/15; autopilot replaced lead mode): play both. Autopilot by default for all but one hero: right default? Is a real-time (action RPG) mode still wanted? Bar labels (Maneuver holds punch/kick/bash; Gear = draw, ready, pick up, drop, drink, bandage). 2026-12-15: wound bars (map, timeline), wound chip, prone lies down + Stand up button, heal glow; compact pane (weapon chips, 2-column grid, a tap acts, no odds or Do-it): play on the phone. Odds now nowhere in the pane: wanted back (hover, the (i))? |
| P2 | Crossing between places: any hitch left (headless can't time frames). 2026-12-16 edge fix (no shift, fewer pops): walk an edge; monsters and people past the edge still not drawn (they appear on crossing) |
| P3 | Playtest fixes: coasts (sea tint, shoals), mountains (slate tiers), Nombangom's temple, doors and windows |
| P4 | Dark dungeons need torches now: which want more lights; which are `lit` (sarnak_fort, orc_castle, orc_mines, temple_maze, temple_court2, temple_palace) |
| P5 | Houses: where they still pop in (chunk lag?); "look made from tiles" |
| P6 | The 14 dungeon rows (`DUNGEONS.md`): each "user to play" |
| P7 | World preview v12: https://claude.ai/artifact/PndLzWQm8YhdDx1c34ev1z; Zhomelonga walked |
| P8 | Never clicked in a real browser: Drink (potions in a fight), foes hidden in a dark fight, wound display, reaction card, ✝n map label, "dying n", body as target, new-game editor, touch, lava, spurts, fires, traps, gm.html reaction pop-up, pips, orders overlay, reach and move rings, phone layouts, overworld crossing stutter fix (chunk carry, deferred save; a99a7306), floating figures bobbing (F20), feat-tree lines routed round cards and stacked on a phone, orders one column and the reaction card at the screen's foot on a phone (F16; shot headless only), walk pad on a touch screen and the fight camera taking in a move's reach (F18), the action bar (slots, long-press and right-click palette, context slot, Words setting, sheet Bar tab, spell symbols) |
| P10 | Still true? (2026-11-11 note, pre-rebuild): "Kalavar's east/west walls flipped" (his walk facings?); kobold den entered walking north, then south |
| P13 | Tiling fixes (2026-12-15, the user's shots): chalk lip, no dry shadow on water, dry bridges made road, bridges across any water, `rathe_rock` out of the scatter. Look at bz_9_5 24,25 and bz_8_9 29,18 |
| P14 | Granite mountains (2026-12-16): the draft's cliffs on every tier and the canyon, over water too; tops `ov/rock-grass.png`'s bare rock (`bedrock` ground). The rock still reads somewhat as flagstones at scale (shots: bz_8_7 12,30): keep, re-roll, or a rockfill? Snow summits and mountain sprites gone |
| P16 | Zones (2026-12-16, `docs/world/ZONES.md`): 23 EQ zones as bands, no canopy walls, 6 grounds, 40 props. Look at `assets/wip/zones/ab-{1,2,3}.jpg`; density per zone, prop picks, mapping. 284 of the 500 left for re-rolls |
| P17 | Region names (2026-12-16; bible `drafts/lexicon.md` "Region names"): 60 regions shown in English (Deep Lake, Rain Sea), native and short form beside it in the top bar (no crossing toast, 2026-12-18); Exeomo, Eyenome, Eyenuma kept. Check: the alike-name rule (Little, compass, plain synonyms), short forms, which natives to keep. Bible draft and Claude Doc Lexicon tab both updated |
| P18 | EQ dungeons (2026-12-17/18, `docs/world/EQ-DUNGEONS.md`): 16 places redrawn on seven EQ zones (Sol, Guk, Kaesora, Veksar, Cazic-Thule, City of Mist, Permafrost), 4 new tilesets, Sol regrade, 88 props; nine quests (six zones, three linking). Look at the zone book (HANDOFF link) and play a quest from each way in. Sprites wanted for the cards: list in the book's stand-ins |
| P24 | Notes (2026-12-20, `docs/world/NOTES.md`): read, look, event, act. Try the dam (bz_6_9), the rendering-pit (bz_7_10), the portcullis lever (ember_castle), a sign (bz_4_2 bounty board, bz_7_9 Charter Board): faced, with a choice or Read it. Seven things now stand solid and drawn as props (not looked at in a browser). Auto move (walk pad Auto, R): try on the phone |
| P22 | Region plan in the world (2026-12-19, `plan:` in `w1-layout.yaml`, `region_plan.tex`): one fill + one patch ground per type, no patch within 5 squares of another type, hills open, Exeomo all lava scree. Lower relief thresholds (`terrain.relief`; the east as the sim: rock 13.5 to 21%, hills 9 to 12% of its land); hills by type (dry grass in the steppe, scree in granite, the fill in desert and lava). Shots `assets/wip/artpass/shots/rp0` (before) v `rp4`. Check: views, FB reaching the Plain (Iitanii's east), sheets standing in for Karana mud (soil) and bone earth (badlands) |
| P23 | Tiers (2026-12-19, `tiers:` in `w1-layout.yaml`, METHOD 1b): the east in 0.3 km steps, terrace edges topped with the level above, slopes between levels (no drops), granite peaks. High Road pass in three levels (Narrows step, riders' ledge, gate step). Wide shots `assets/wip/levels/` (`tools/bigshot.sh`). Check: step height, ramp gap and keep, peak size, the pass |
| P19 | Cold (D1): walk the Ice fortress bare, then in furs; does the log's "tiring with the cold" warn enough, or is a cold chip wanted? |
| P20 | Pixel theme (F17 closed, D10): anything on title, creation, parley, pack, journal, standing that still looks off? |
| P21 | Action bar (built 2026-12-19, `melee/ACTION-BAR.md`): play it. Symbols readable at 26 px? Spell form colours (range red, area orange, heal green, ward blue, boon yellow, bane purple, summon teal) right? Default bar right per hero? Old 8 buttons as the Classic preset |
| P15 | Editors (2026-12-16, `node tools/editor.js`): try the map and character editors; wanted: tile thumbnails in the palette, monsters placed from the map, a region (rect) copy/paste? |
| P12 | Art (2026-12-15, `ART-IMPROVEMENT.md` E, F): on hold for the user's new art guidelines. Then: mountains as stacked tiers (`shots/eq-mountains.png`) right direction? Building grade (F3): which kits still stand out? Kurn wall: place where? |
| P9 | Art to make: vampire, Kawe, human statue (Moelra's Clearer); gear trial step 1a |
| P29 | Vox Machina book sprites and scenes (2026-12-30, `assets/voxmachina/`: `lineup.png`, `views.png`, `scenes/contact.jpg`): second look: do the redone dwarves, ogre, Scanlan and dead naga suit? Then the 7 scenes short of their brief (listed in its README; 45 of the 100 left), and a budget for the 13 gear variants and the next book's scenes. |
| P28 | Towns, villages and the ground (2026-12-26, `docs/world/ART-REVISION.md`): walk any plan town (Isdi bz_8_8, Zhomelonga bz_1_6, Ixiumu bz_6_9), a few villages (Karvar bz_8_8, Teten, Umu, Shezheua), then any coast, marsh or wood. Every town now has Isdi's work: whole-picture houses, doors a figure can use, open ground round every building, walls of one stone. Do the eight look right beside Isdi? Are the villages the right size, and does each look like its people's? The volcano's crater (bz_5_8) has its way in on the east side. On a phone: quick taps on the pad should step and never zoom (emulated only) |
| P27 | Info dumps cut (2026-12-26): 102 entry and building lines trimmed to what is seen on arriving (hearsay, backstory and unmet names out; small details in them are free to change, written without the bible); Standing lists only factions met or heard of; title tagline gone. Read a few in play: any still telling too much? The title's "How it plays" (closed by default) kept |
| P26 | Voices (2026-12-26, `docs/world/VOICES.md`): the user, first read: lines made no sense, people rambled at first meeting. Now everyone opens with a short hello, and the townsfolk's news and stock replies are plain. Of the 131 written people's longer answers, nine people's on the High Road were re-read (clear); the rest not yet. Read a few in play. Start with Marta (Karvar), Kasra (Barjiy), Asmshara, a gnoll, an official, Quxamba. Can you tell the people without the name? Too oblique anywhere to know where to go next? |
| P25 | Blows (the user, 2026-12-25; melee BUILD): Thrust and Swing, Quick and Powerful toggles (Z, X), Ready, the hero's slots under More (M). Play it. Calls made: a hand-and-a-half weapon swings two-handed when the off hand is free (one Swing button); a Powerful swing can't be parried, a Powerful thrust can; Quick is harder to meet, Powerful easier; Ready holds till the next beat and strikes the first foe to step into reach, unasked |

## 3. Fixes (C)
| # | Item | Size |
|---|---|---|
| F-EQ4 | Ice doors (bz_7_7 `ᚠ`, `ᚡ`): the open-world glacier (`◇`, `snowcliff.png`) is a flat top with a low lip, no face, so a door's wall appears only inside its decal; the ice hole came out a third of a hero's height. Tried 2026-12-18: glacier as the Ice fortress wall cliff set (free) reads as grey quarry rock, reverted. Fix: a glacier face cliff set chained on the current glacier top (pro, 25), then both doors repainted into it at hero scale (2 × 6). No credits until 2026-12-24 |
| F-EQ3 | Quarry Scar drain door (`blend_drain`, bz_2_8 `ᛕ`): an upright arch painted on flat paving reads as both vertical and horizontal. Move `ᛕ` to the foot of a wall or the scar's cut face and repaint (6 credits; none left until 2026-12-24) |
| F10 | Dungeon joins: `node tools/joins.js` lists 7 (sewer, lost temple, Guk, Vek, Kae, Mist); the open world has none | S |
| F11 | Liquid against walls has no rim (needs a wall-foot piece per liquid) | M |
| F12 | Old sets: sewer wall tops light, sewer diagonals, lava blobs on a 3-grid, citadel floor light, grey strip north of south hills, trail ends straight at swamp east exit, Tarnhold overlook low; `lift: false` cliffs, towers small, road won't join paving; ember_hall, ember_warrens edges unreviewed | M |
| F14 | `orc_castle` rooms read empty at bible size; Lost temple interiors not redrawn to the bible's sizes | L |
| F22 | Small things left in the open world: Insoma's barge overlaps the boardwalk ([17,28]); two buildings are still one-square props (the toll house at the Third Stone, the pilgrims' inn in Ritromgago); ground patches may touch a road (ART-REVISION T5) | S |
| F15 | Town records: 30 drafts (no factions, forges, citizens) | M |
| F20 | Moving water never watched; ford stones and sewer still (floaters bob 2026-12-19, unwatched: P8) | S |
| F21 | 16 people never talk to a new party (`kos: 0`, their faction starts at -20 or -30, and what would raise it is behind the same refusal): `grave_cult` (Zhaneyumba, Kazhoewu, the dead trader, Jabiku, Ama, Wenmar, Jabiku's buyer), `kobolds` 4, `cinder_goblins` 2 (Mboa, Thaada), `fire_giants` 3. Shuts Shegambea's guest-right and Compact and Thaada's toll. The user to rule: lower `kos` below each start (recommended), or a way in from outside. `wilds` fixed 2026-12-26 (Ishamar and five others) | S |

## 4. Not built
| # | Area | Item |
|---|---|---|
| N2 | World | Quests on the built places (BUILD 5.3); factions without standing effects, kos, perks; cities are menu shells; no Lodge faction |
| N3 | World | Per dungeon (plan "Built" lists): High Road (musk, goat path, toll bridge, duels, Islag's money), Karvar (pen tunnel, ghosts on looting), Lost temple (breath, scald, wall vote, Eater, Rite), Exeomo (heat, eruption, quota bell, strike, Pyre), Ingouma (Choir, hunger clock, Ombeya's pool), Ihizingo (nights clock, layer weapons), Inggomi (song as leash, ash-ghosts), perils (brine sinks, glass, stormy night, dawn clock), Labyrinth (Breathing Walls, charge rule, Horn-Duel, the Making), Ritromgago (Feast riot, strike, Nine at dawn), Ngoumigami (sandstorm, Sink, fever, Kingless gate), Shegambea (Audience, Pardon, duel), Ice fortress (whiteout, calving, the White's fight) |
| N4 | World | Monsters don't patrol; no hiring, restocking, hunger; torches don't burn down; no light spell; festivals, weather |
| N5 | World | Namba's door leads nowhere; Nsouga camp-town, Eirenoumbe not laid; Sharjavar stockade; city walls (`ART.md` 17) beyond `fort`; Thysgnon's home |
| N6 | World | Web chasm, vestibule statue traps, kobold queen, mine furniture, slave-cabin quest, desert people, inns, Tarnhold |
| N9 | World | From the notes audit (`NOTES.md` D rows): the Quiet Barge's landing (ig_cistern `B`) opening on a revisit; the far door's dawn clock (nb_catacombs `F`; inside a dungeon, so ask first: no day or night there); the Kingless Ward barring a party carrying regalia (ng_house `K`) |
| N11 | World | Night on the overworld (the user, 2026-12-26): vampires and werewolves only at night (not Shegambea's pack), undead more numerous and active then. No clock on standing monsters or wandering tables yet: a legend monster's `requires` is never read (the Laughing Hollow's gnolls, bz_7_10 `L`, stand there at noon) |
| N7 | Melee | Autopilot: companion AI pass (follow the lead, roles, no kiting into the dark; sim companion-run v player-run); real-time driver if P11 wants it. BUILD steps 1-10; feats outside a fight (`auto: false`); capstones (Striker, Fencer, Assassin, Technique, Runner, Charmer, Menace, Wilds); running off a fight's edge; cover in the AI's footing; companion-choice screen; hero mode doesn't scale auras, constriction, traps, condition damage; harm as a list |
| N10 | Melee | Ready: the AI never readies; a readied blow isn't drawn on the map or timeline; gm.html has no toggles (its 8 fixed buttons list every mode) |
| N8 | Magic | Ethereal, Counterspell, Reflect; Mysticism's unlocking and foresight; reagent books, an Alchemy read; kind lists following traits; crafting; epics; foes laying runes; runes seen by Perception |

## 5. Tuning (sims)
| # | Item |
|---|---|
| T1 | First blow wins 75% of mirrors (target 50-60%; Cyrus 100%); SPD wound wins the spear mirror 90%; L1 `knight` beats an L8 hero 11%; two-hander beats sword and shield 61% |
| T10 | Blow modes untuned (`CONFIG.blowModes`, best guesses): Quick ×0.6 ticks, ×0.7 stamina, damage P/S/B ×0.9/0.75/0.5, +1 to hit; Powerful ×1.5 ticks, ×2 stamina, ×1.1/1.3/1.6, −1, lead +0.2. A Powerful two-hander costs 20+ stamina. The AI picks modes by its usual scoring (no tuning of when) |
| T2 | Tiers flat (tiers.js counts fights lost, not heroes dead); court deaths 0.03 -> 0.08; valley deaths 0.53 -> 0.69, rising with party size |
| T3 | Swarm loses at N 3; head share 21-28% (< ¼); hall kicks 21-25%; heroes wait winded 39% with a blow in reach; party of 4 clears court less |
| T4 | AI: overvalues Bait and Rally; +1 Anticipation makes Beren worse; Longsword swing never chosen; `foresee` omits AP, wards, oils, knockback… |
| T5 | Off tier: legionnaire 0.87, slaver 0.86, iceGoblin 0.66, iceGiantWarden 3.0, shrineGuard 1.0, brineWarden 1.0, mujugaziRider 0.28, patientNecromancer 0.20, quxambaKing 1.15 (target 3.5), minotaur soft at L5; golems clay 5, iron > 6 |
| T6 | Encounters: wolf fights at L2 8-17% (Shegambea); Ingouma raiders 25%; ice raid 0-25%; bone guard 0%; standing groups thin where open ground is scarce; tier III-IV thin |
| T7 | Unmeasured: Rally, Command, To Your Feet, Demoralize, Name the Weakness, Vanish, Feign Death; Whirlwind; hit-location numbers; strong magic items; Overchannel; prep times |
| T9 | Labyrinth east patrol (2 raiders) 100% won at L6, west 63%: why soft |
| T8 | Holding a grapple free at steady state (levels: D8 takes a level off after the first place, FINDINGS "XP base 200") |

## Closed by this audit
Stale or done: jetty tiny (now `fr_barge`); `old_wound` and its Suracayl topic (retired 2026-12-12); "phase 5" doors
(all built but Namba: N5); slit-window wall grid (casements 2026-12-12); defeat menu (rise at home, 3.5); random
encounters too frequent (0.08, 3.7); cyan fringe; zone items; repeated coast band (not reproduced); goblin thrown on
its own trap walks it (fixed: a throw drives); `nb_priest` unplaced (now at the temple door); Close in cost (now shows
the move); Lost temple court unnamed on screen (Birasah is the GIS lake: kept; sites now named in the title,
`sites` from worldgen; other dungeon sites take a layout `name:` when wanted). Followers on exit squares (the trail kept the old place's
squares through a door: now reset per place). `ui-node` cloud timeout (one test sampled open places every 3rd square, 17 min:
now every 7th).
