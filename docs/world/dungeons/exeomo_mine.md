# Exeomo mine
Status: ruled 2026-12-05 (defaults); built 2026-12-05 (branch `exeomo-mine`), interiors kept. Bible: `notes/bible/drafts/dungeons_highlands.md`, "The Volcano Mine of Exeomo" (history, "The kobolds' question", "What the Red guards", "The ruler and the court", Areas 1-4, "Allies among the denizens", "Three ways through", "Ties", "Revisits", "Art").

Tier II-IV. Door: bz_5_8 [16,42], trail (OVERWORLD §7). Open land there L3; area 1 L4 (§6, gap +1). Levels: A1 4, A2 5, A3 6-7, A4 8-10.
The prototype layout (a traced adventure map: goblin halls, kobold realm, giants' citadel, dragon king) is replaced; its places are reused where the bible's shape fits.

- One efreet (the user, 2026-11-30): Pavur alone; the bible's bound efreeti (Thewe's lamps, ferry, door) are fire
  elementals or imps; random lava-lake efreeti dropped. Departs from `dungeons_highlands.md` Area 3.

## Areas
| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1a Rim and Salt Floor (switchbacks, cairns, Boil, Salt Pans, Salt Pens, Mine Mouth) | II | 80×60 (now 78×65) | `ember_hall` | redraw | lava beetles, Cinder goblin ambushers, salt-cutters (kobolds), 1 giant whip-hand, 4 Fire-Tongue foremen, Ibrati scout (carter) | Goblin ambush on the switchbacks; beetle swarm at the Boil at dusk; salt crust over scalding brine |
| 1b Counting-House | II | 36×26 | `ember_barracks` | redraw (masonry set) | Factor Bulale-Sozho, a dozen hired guards | Ring work begins: the hire; who steals ingots |
| 1c Cinder Caves | II | ~60×50 (now 78×55) | `ember_castle` | redraw | Chief Mboa, ~150 Cinder goblins (≈25 placed), shaman, champion | The parley at Mboa's black-rock seat; the chimney |
| 1d Cave cells | II | 32×24 | `ember_jail` | redraw | jailers; captives (kobold runaways, a Lodge scout) | Break out a captive |
| 1e The chimney | II | ~12×30 | `ember_chimney` | new | none; a climb (feat checks) | Secret way in or out, north rim |
| 2a Pens and Bell Hall | II-III | 70×70 (now 69×86) | `ember_kobolds` | redraw | Overseer Esrsaur, giant pairs, Fire-Tongue foremen, Thouga-Aama, Jouwa and the Lamp-Talk, 1,600 sleepers, imps | The quota bell: a short gallery loses rations |
| 2b The Workings (red veins, children's veins, ingot store, overseers' walk) | III | ~60×40 (now 68×42) | `ember_warrens` | redraw | kobold diggers in chains, foremen, giants in pairs, imps in the cracks | The collapse in the children's veins |
| 2c Mihlin crew's fort | III | 42×28 | `ember_gnomes` | keep (ruled: gnomes stay) | gnome warriors, clockwork gnomes and spiders | Open the gate by parley |
| 2x Overseers' Gallery (secret) | III | ~24×16 | `ember_gallery_x` | new | Mujumbua's lizard overseers, dead and counting | The ledger that names the Ring's buyer |
| 3a Forge-Hall | III | 80×60 (now 60×76) | `ember_citadel` | redraw | Jarl Brigsaavr, ~20 giant smiths, giant families | The forge-contest or the wrestling |
| 3b The Lava Lake | III | 44×32, tower on the island | `ember_lake` | redraw | Thewe, imps, fire elementals (one pulls the ferry) | The chain-ferry across lava; Thewe can stop it mid-lake |
| 3c The Great Furnace | III | 22×20 | `ember_pit` | redraw (role changes) | Pavur (bound efreet), 2 fire elementals | Pavur's release: burns half the hall unless freed under a promise |
| 3d The Deep Door and vent-shaft | III-IV | 36×40 | `ember_duct` | keep | 2 fire elementals at the door; beetles, imps in the shaft | Door guarded; the secret vent-shaft from Thewe's tower |
| 4 The Throat | IV | 60×60 (now 34×30) | `ember_lair` | redraw | Mutluzhulu the Red, fire elementals; Factor's copies | Parley on the hoard; the eruption cycle; the eggs |

Count: 14 rows, 12 existing places all reused (10 redraw, 2 keep), 2 new (`ember_chimney`, `ember_gallery_x`).

## Entrances and links
- Door: rim gate E (bible Area 1) -> `ember_hall` `<`, trail from the Ore Road side.
- Second way in (OVERWORLD §7 "side duct, open ruling"): propose the bible's chimney: `ember_chimney` from the north rim, up to `ember_castle`. It is secret, needs Mboa's leave or a climb (sneak route). `ember_duct` stays the deep link (vent-shaft), not a door. See R1.
- Sky: anyone with wings may enter the Throat open to the sky (bible Area 4); out of scope until flight exists.
- Links:
  - `ember_hall` Mine Mouth -> `ember_kobolds` (Area 2). Giants check every load.
  - `ember_hall` Counting-House door <-> `ember_barracks`; Cinder Caves mouth <-> `ember_castle`; cells stair `ember_castle` <-> `ember_jail`.
  - Chimney `ember_castle` <-> `ember_chimney` <-> overworld north rim.
  - `ember_kobolds` <-> `ember_warrens` (workings); secret false vein to the Lamp-Talk den; secret to `ember_gallery_x`.
  - `ember_warrens` east bridge <-> `ember_gnomes` (kept; second gnome gate from the Cinder Caves is dropped).
  - Lift (walked by thirty kobolds): `ember_kobolds` 6 -> `ember_citadel` lift landing. Runs only if the wheel crew is willing or the party works it.
  - `ember_citadel` <-> `ember_lake` (west door) <-> `ember_pit` (Furnace off the hall).
  - Deep Door `ember_citadel` -> `ember_duct` -> `ember_lair` landing ledge. Thewe's tower vent-shaft -> `ember_duct` -> `ember_lair` (secret).
- Dropped links: hall's east tunnel to the duct, harvester-pit rope, jail stair to the duct, pit-trap falls into the efreet (old traps; Pavur is bound, not a trap).

## Three settings (per area: combat, sneaking, talking; allies and standing)
| Area | Combat | Sneaking | Talking | Allies, standing |
|---|---|---|---|---|
| 1a | Goblin ambush, beetles; heat and scald at Boil and Pans | Cairns, the dead-drop under the ninth; avoid giant gate checks with a Fire-Tongue brand | The carter scout; guides for hire at the caves | Mboa (pay iron or salt, or join one raid on a train) |
| 1b | A dozen hired guards (Factor dies: Ring hostile) | Ledgers, the hire | The Factor: hire, reform bargain | Ring (Factor) |
| 1c | ~25 groups, champion, shaman; Mboa fights at the seat | Chimney, secret ways | Mboa: leave, guides, a raid | Cinder goblins |
| 1d | jailers | take the keys | trade a captive for standing | kobolds, Lodge |
| 1e | none | climb (feat) | needs Mboa's leave | - |
| 2a | Esrsaur and pairs: hard, loud, lethal (fast fights, armor matters) | Overseers' walk is timeable; Fire-Tongue brands as disguise | Thouga-Aama: the price of freedom; Jouwa: help the Lamp-Talk steal, arm them, organise the strike | Lamp-Talk (closes Thouga-Aama), Fire-Tongues |
| 2b | giants pairs and foremen in tunnels | children's veins: only small folk fit | foremen bargain rations | Lamp-Talk |
| 2c | gnome patrol; clockwork | none | Sergeant parley opens the gate; warden's quests | `deep_gnomes` |
| 2x | undead overseers (dead and counting) | enter by the secret | read the ledger | none; Muulau, Xalgoz, the Ring would pay |
| 3a | 20 smiths in their hall: do not | smuggle, Thewe's vent | guest-right: bring craft (forge-contest) or wrestle Brigsaavr | fire giants; Esrsaur killed in formal challenge costs no standing |
| 3b | elementals at the shore | the ferry; vent-shaft | Thewe: trade an egg, a vial, or silence | Thewe |
| 3c | Pavur loose in the Furnace room | - | free him under a sworn promise; he fights once for you | Pavur |
| 3d | elementals at the door | vent-shaft | the Door opens by Brigsaavr's leave | - |
| 4 | the Red fights from the air until grounded (wound or vents); heat attrition each beat: fire-proofing decides | empty the Pyre, take an egg, smuggle a hundred kobolds | full social fight: the ledger, the White, the clutch, the Eldest; the White's proved warning moves it | the Red (serve the Ring, or carry the White's warning) |

## Reused
- Maps and tilesets: all 12 places, `cinder/`, `ember/`, `jungle/`, `w1/`; masonry set for the Counting-House. New: salt-pan tiles, a giant-scale forge hall, obsidian walls for the Pyre (bible Art).
- Gnome fort kept whole (gate, forge, clockwork, patrol sergeant).
- Lava terrain (`$`, `)` bridge, scald), murder holes and portcullis from the prototype: murder hole kept at the Counting-House door, the portcullis becomes the Mine Mouth check.
- Dropped from data: `goblinKing` seat and the "goblin king" quest as a kill-job (Mboa is a chief to deal with), gorge hounds (wolf art: mammals live on Uvue), `steamElemental` spirit and kobold sacred pool, kobold king's champion fight as a must-fight, `giantShade`, giant king, warlord, magus, wizard, vestibule (bible has a jarl and a nephew), `redDrake` (no bible place; art missing), `efreetLord` as pit trap.

## Monsters and NPCs
Target M = heroes for an even fight (`tools/tiers.js`; 1 tier-3, 2 tier-4, 3.5 tier-5, 6 epic). Proposed, unrun. Re-level Cinder goblins and kobolds to the area's level by encounter size and gear, not HP.

| Who | Id | Sprite (have / need) | Target M |
|---|---|---|---|
| Cinder goblin, archer, warrior | `fireGoblin`, `fireGoblinArcher`, `goblinWarrior` | have `goblin-orange` | 0.6 |
| Chief Mboa | `goblinKing` renamed | have `goblin-king` | 3.5 |
| Cinder shaman, champion | `goblinShaman`, `goblinChampion` | have `goblin-orange`, `goblin-warlord` | 1, 2 |
| Lava beetle, queen | `lavaBeetle`; new `beetleQueen` | have `lava-beetle`, queen scaled 1.6 | 0.6; 3.5 |
| Kobold diggers, foremen, cutters | `koboldWorker`, `koboldWarrior`, `koboldSpearman` | have `kobold-*` | 0.35, 0.6 |
| Thouga-Aama | `koboldKing` renamed | have `kobold-king` | 3.5 (parley first) |
| Jouwa, Lamp-Talk | NPC; `koboldHunter` | have `kobold-claws` / `kobold-bow` (stand-in; lamp-pole later) | - |
| Overseer Esrsaur | `fireGiantGuard` renamed | have `fire-giant-armored` | 3.5 |
| Brigsaavr | `fireGiantKing` renamed | have `fire-giant-king` | 3.5 |
| Giant smith, young | `fireGiant`, `fireGiantYoung` | have `fire-giant` | 3 |
| Hired Ring guard | new `ringGuard` | have `crusader` recolor | 1 |
| Factor Bulale-Sozho | NPC | have `dragonborn-blue` (elderly: recolor grey) | - |
| Ibrati scout (carter) | NPC | have `crusader` recolor | - |
| Pavur (the only efreet), door elementals | `efreetLord` renamed; `fireElemental` | have `efreeti` (Pavur), `fire-elemental` | 3.5; 2 |
| Fire elemental, imp | `fireElemental`, `imp` | have | 1, 0.35 |
| Gnomes | `gnomeWarrior`, `clockworkGnome`, `clockworkSpider` | have | 1, 1, 0.6 |
| Overseers (dead) | new `overseerShade` | have `lizardfolk-skeleton` | 1 |
| Thewe, the Red Moon | NPC / boss | NEED 1: elven fire-witch, white hair, red-black robes, barefoot, ember-tipped staff, two imps on her shoulders | 3.5 |
| Mutluzhulu, the Red | `dragonLord` renamed | have `dragon-lord` (was Nagafen) | 6 (epic) |

Engine and data asks (flagged, not built):
- Heat: per-beat Fire attrition in hot places (Throat, Furnace room, Boil), reduced by gear, feat, or consumable; a lifetime stat in the melee track.
- Eruption: timed vents (terrain that floods every ~100 ticks); `terrain: scald` for brine.
- Lift and quota bell: a link kind with conditions; a bell event that flips encounter state.
- Parley with the Red and with Thouga-Aama as social fights (talking track).
- Disguise: Fire-Tongue brand as item that turns kobold encounters to non-hostile.
- Kobold ally group: freed kobolds as a faction `lamp_talk` with standing; free-kobold endings are revisit states.

## Art (never create_character)
- New: Thewe only (sprite above).
- Stand-ins by recolor in `data/art.yaml`: elderly Factor, Ring guards, Ibrati scout.
- Tiles: salt pans (white crust, brine pools), forge-hall (giant scale), obsidian for the Pyre.
- Props: three red-black eggs in a vent, obsidian-sealed bones, ore carts, salt blocks, quota bell, brass lamps (props, empty).
- Animate only per `docs/guide/ANIMATION-LEDGER.md`; spend only in a set budget.

## Quests and flags
Holdovers `ember_king`, `lost_miner`, `cartographers_legacy` (gnome quests) are rewritten (AUDIT: "Exeomo plan: the kobolds' question"). Ids provisional.

| Quest | Giver | Flags |
|---|---|---|
| Wages (T II) | Factor | `exeomo_hired`, `exeomo_train_held`, `exeomo_thief_named` (expose or join the Lamp-Talk) |
| The Return (T III) | Factor | `exeomo_tooth_carried`, `exeomo_pyre_seen` (proof: the Ring lies to its own) |
| The Red asks (T IV) | the Red | `exeomo_red_asked`, ties to Ice fortress (White's head, Winter Scale) |
| The kobolds' question | Jouwa or Thouga-Aama | one of `exeomo_strike`, `exeomo_revolt`, `exeomo_smuggled`, `exeomo_reform` (rations, no children in the deep, salt share) |
| The forge | Brigsaavr | `exeomo_forge_won` or `exeomo_wrestle_won`; `exeomo_esrsaur_challenged` |
| The Furnace | Pavur | `exeomo_pavur_freed` (promise sworn: `exeomo_pavur_promise`) |
| Thewe's price | Thewe | `exeomo_thewe_egg`, `exeomo_thewe_blood`, `exeomo_thewe_silent` |
| The ledger | the dead overseers | `exeomo_ledger_read` (buyer marked with a scale) |
| The gnomes (rewrite of 3 old quests) | Warden Odda / Wila | `gnomes_trust` (kept), `freed_fennick`, `cord_delivered` (to Ysa: reassign giver) |
| The clutch | none | `exeomo_eggs_left`, `exeomo_egg_taken`, `exeomo_eggs_destroyed` |

- Factions: `cinder_goblins` keep; `deep_gnomes` keep; `kobolds` (rename `fire_tongues` and `lamp_talk`), `fire_giants` keep; new `ring_factor`, `the_red`, `thewe`.
- `old_wound` (epic): `read_citadel_tablet` has no home (no citadel tablet in the bible; the Overseers' ledger is the nearest). Rewrite the epic from the bible; see R6.
- Ties: Sharjavar and the Assay (ore road), the orc valley (tolls), Lantern Order (sulphur), Ibrati Lodge (scout, lost spear in the Pyre), Black Moon (Thewe), High Road plan (#1: cutting trains starves the pass town).

## Sims: tiers.js --enc, crawl.js, pace.js (≈ a day an area)
- `node tools/tiers.js fireGoblin goblinWarrior koboldWarrior fireGiantGuard fireGiant efreetLord beetleQueen goblinKing koboldKing dragonLord --n 24 --level 4` (then `--level 6`, `--level 8` for the giants and the Red).
- `node tools/tiers.js --enc ember_hall/switchbacks --enc ember_castle/seat --enc ember_kobolds/bell --enc ember_citadel/forge --enc ember_pit/pavur --enc ember_lair/dragon --heroes 2,3,4`
- `node sim/crawl.js ember_hall ember_barracks ember_castle --party 3 --n 30 --metrics` (A1); `ember_kobolds ember_warrens` (A2); `ember_citadel ember_lake ember_pit` (A3); `ember_lair` (A4). `--campaign` in area order.
- Heat: `node sim/crawl.js ember_lair --set heat.perBeat=1` vs `=0` once the rule exists.
- Pace: `node tools/pace.js ember_hall ember_barracks ember_castle ember_jail ember_chimney ember_kobolds ember_warrens ember_gnomes ember_gallery_x ember_citadel ember_lake ember_pit ember_duct ember_lair`.
- After maps: `node tools/walls.js`, `node tools/diagonals.js`, `node tools/joins.js`, `node tools/validate.js`.
- Not reviewed for edges (world HANDOFF): `ember_hall`, `ember_warrens`; check them with `tools/walls.js` first.

## Checklist
- [x] maps (1e, 2x) - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-05)
| Area | Place | What |
|---|---|---|
| 1a | caldera floor of layout site `exeomo` (marks) | Counting-House door `ж`, Short Freedom cairns (`short_freedom_seen`), Salt Pens (salt-cutters; whip-hand and Fire-Tongues, docile: 0% for L3 parties), the Boil (beetles), the Salt Pans and the beetle queen (queen + 2), a Lodge carter (`lodge_scout_met`), chimney top `о` on the north rim; `M` -> Cinder Caves, `K` -> Mine Mouth |
| 1a/1c | `ember_hall` "The Cinder Caves", `ember_castle` "Mboa's Seat" (maps kept) | Chief Mboa (throne docile, parley; chimney leave `mboa_leave`); chimney door `ч`; old duct links dropped |
| 1b | `ember_barracks` "The Counting-House" | Factor Bulale-Sozho (hire `factor_hire`, reform); hired guards (docile; `assayTough` stand-ins); door `о` <-> floor |
| 1d | `ember_jail` "The Cave Cells" | a kobold runaway; duct stair dropped |
| 1e | `ember_chimney` 12 × 30, new | the climb (no feat check yet) |
| 2a | `ember_kobolds` "The Pens and the Bell Hall" | Thouga-Aama (king, docile, parley), Esrsaur, Jouwa (Lamp-Talk), false vein `ж` -> 2x, lift `л` <-> Forge-Hall |
| 2b | `ember_warrens` "The Workings" | renamed only |
| 2x | `ember_gallery_x` 24 × 16, new | dead overseers (`lizardSkeleton`), the ledger (`overseers_ledger_read`) |
| 3a | `ember_citadel` "The Forge-Hall" | every giant group docile; Brigsaavr (warlord parley; guest-right `brigsaavr_guest`); lift landing |
| 3b | `ember_lake` | Thewe; vent-shaft `в` <-> Deep Door |
| 3c | `ember_pit` "The Great Furnace" | Pavur (efreet docile, parley; `pavur_promise`) |
| 3d | `ember_duct` "The Deep Door" | hall, castle and jail links dropped; vent-shaft in |
| 4 | `ember_lair` "The Throat" | Mutluzhulu (parley) |

Departures: interior maps kept (bible layouts not matched); surface features as marks on the existing caldera ring,
not a full Area 1 stamp. Not built: heat, eruption cycle, the climb's feat check, Mboa's leave gating the chimney,
the quota bell, the strike, the Pyre and clutch, the ferry, Pavur's release, endings, Ore Road ambush, Thewe's sprite.
Gnome fort kept as is (who they are: plan default, a Mihlin survey crew; not yet written in).

## Rulings (the user, 2026-12-05: all defaults)
1. Side duct (world HANDOFF, §7): Rec: no duct door. Use the bible's chimney (`ember_chimney`, north rim, Mboa's leave or a climb) as second way in; `ember_duct` stays an inner link. Update OVERWORLD §7. Square on the north rim: set at 3.x.
2. "Mine's groups back after testing?" Rec: no; all encounters are rewritten by tier here. Unsure what "groups" meant (stripped encounter groups, or faction groups): say if the second.
3. Area 1 surface: door map (§7, `ember_hall`) or overworld terrain (the rule: a village or ruin is walked)? Rec: door map for the Cinder Caves, Counting-House and Mine Mouth; the switchbacks, cairns, Boil and Pans as caldera terrain on the overworld if worldgen can carry them, else keep `ember_hall`. Lead (2026-11-30): CLAUDE.md rules a settlement or ruin built on the surface, walked on the overworld, or underground behind an entrance; a village on a door map breaks it. Default: surface parts on the overworld (stamp/overlay), only underground parts behind doors.
4. Gnome fort: keep (ruled). Who are they? Rec: a Mihlin survey crew cut off in a collapse, hired for the Red's mine before the quotas (the bible is silent); confirm or give a different reason.
5. Mboa and Thouga-Aama are no longer kill-jobs (bible: the "king of kobolds" is a collaborator, Mboa a chief with a market). Rec: both fightable but standing and parley first; the old goblin-king kill quest dies.
6. Epic `old_wound`: no citadel tablet; the Avatar is gone. Rec: retire it here; rewrite the epic from the bible (Pyre, Scale, Eldest).
7. Heat (engine). Rec: per-beat Fire attrition with fire-proofing from gear, feat or oil; no new HP. Needs the melee track; before Area 4 is built.
8. Eruption cycle in the Throat: terrain on a beat timer. Rec: build with heat; otherwise the Red fights unchallenged in the air.
9. Endings (kobold town, giants' mine, new Ring overseer; eggs hatch in a year): which are built at phase 5, which are flags only. Rec: flags only, built as revisits later.
10. Tier II job on the Ore Road (escort the trains) happens outside the dungeon. Rec: one ambush encounter on overworld road; Tier II hire scene only inside the Counting-House.
11. Factor sprite: use `dragonborn-blue` recolored (bible says Crusader or Arvir). Rec: dragonborn; confirm.
12. Giants' scale: Brigsaavr ~20 smiths is a lethal hall (tier 5 each, M 3). Rec: they never fight as a mass; the hall is a social setting with an exit by leave or the vent-shaft.
13. Thewe sprite (one new): spend generations for it now or use `dread-shaman` recolor until budget set? Rec: stand-in, new sprite once the budget is set.
