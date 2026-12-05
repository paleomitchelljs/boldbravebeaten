# High Road pass
Status: ruled 2026-12-05; building (branch `high-road-pass`). Bible: `dungeons_road_wastes.md` "The High Road pass" (areas A-E, Three ways through, Allies, Ties); `cities_southeast.md` "Sharjavar, the pass town"; `part_sharjavar.md`; `adventures.md` "The Woman the Gnolls Took" (Dry Gully warren: side quest, not planned here).

Tier I-II. One chain on the road (OVERWORLD §4, §7): south gate (`umu` link) -> A -> C -> Sharjavar -> D -> E; north mouth to `ixiumu`. B hangs under A; D2 opens off D. Walked on the overworld (CLAUDE.md): A, C, D are overlays on the pass slots, not separate maps; B, D2, E are doors.

## Areas
Footprints are the bible's, in squares as written (unsure they fit the 64 slot: Ruling 8). Levels: §6 (I 1-3, II 4-5).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| A. Outer Warrens | I (L2-3) | 64 × 48 | `hr_warrens` overlay, thorn band, pass south end | new | gnoll scouts, Red Daughters, carriers; Old Tally | the rendering-pit fight (vats: a shove kills, tallow burns) |
| B. Deep Den | II (L4-5) | 52 × 44 | `hr_den` (door: A9 down-shaft) | new | Packmother, daughters, pups, carriers | audience on the hide-bed, or the boss fight; marrow-hall rank fight |
| C. Third Stone and the Narrows | I-II (L3-4) | 90 × 30 | `hr_narrows` overlay, pass canyon, road and toll bridge | new | Assay toughs (6), Toll-Breakers (a dozen riders), drovers, a gnoll lookout | the toll standoff; the Narrows rock-drop |
| S. Sharjavar | I-II hub (L4) | stamp 2 (§3); the Draw is ≈ 800 paces, so ~20 × 6 drawn (unsure, Ruling 3) | `sharjavar` walked settlement (§3, §4) | new | the Assay, marshal, factor, hostages, agents of every power; no fights inside the markers | the Level duel (noon, registered, taxed); Weighing Night |
| D. Orc Valley | I-II (L3-4) | 80 × 64 | slot `bz_7_9` ground + overlay `hr_valley` (outside of `orc_castle`/`orc_mines`) | slot yes; overlay new | legionnaires, slavers, valley-born families, froglok slaves, pen-sergeant | pay-day at the muster ground; the quarry revolt; the mud pits (Kalavar) |
| D2. Slaver caves (mine, quarry) | I-II (L3) | 36 × 28 (as built) | `orc_mines` | yes: redraw (AUDIT) | orc miners, slavers, overseers, froglok labour (Umezi) | the great cut; the pen key |
| E. The Camp | II (L4-5) | 56 × 48 (built 34 × 28) | `orc_castle` | yes: redraw (AUDIT) | Warlord Islag, officers, Paymaster Hilth, Assay factor | the pit duel; the counting-house |
| F. Undercroft (sealed stair under the Warlord's hall) | II-III | not sized | `hr_undercroft` | new, **deferred** (bible Revisits) | froglok dead, ancestor stones | not planned; stub the stair only |

7 areas planned, 1 deferred. Reused: 2 places (`orc_castle`, `orc_mines`) + slot `bz_7_9`. New: `hr_warrens`, `hr_den`, `hr_narrows`, `sharjavar`, `hr_valley` overlay (+ deferred `hr_undercroft`).

## Entrances and links
| From | To | How |
|---|---|---|
| `umu` road | A | south gate bz_8_9 [26,13] (§7), the pass's first scrub hills |
| A (goat path) | Karvar | trail south; unsure (Ruling 1) |
| A9 down-shaft | B1 | stairs; B9 back |
| B9 breach | Karvar cellars area 3 | stairs link; shared with `karvar_cellars.md` (Ruling 2) |
| B8 Red Daughters' run | Karvar cattle pens | tunnel to an overworld mouth near Karvar; opens from inside only |
| A | C | road north; Mir Well, Third Stone, Narrows on it |
| C | S | road; south gate with the Charter Board |
| S | D | north gate to the Debt-Gate (D9): orcs' toll and an Assay clerk's |
| D | D2 | quarry hill cave mouth (`orc_mines` `S`, `at: M`) |
| D | E | gate and drawbridge (raised at dusk); `orc_castle` `S` -> `G`; moat culvert under the counting-house (sneak) |
| D north | `ixiumu` | north mouth bz_7_9 [32,26] (§7), second way in |

## Three settings
Standing: gnolls (`gnoll_pack`), orcs (`orc_company`), the Assay. Gained by deeds the bible lists (Allies): carcass left at a cairn, pup returned, no burning (gnolls); pit duel won, contract read aloud, deserter brought in (orcs). The "Together" lever (cords and the 9741 contract against the toll charter) is the endgame arc, not planned here.

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| A | Armor wins in the burrow narrows. The thorn-blind bait (3-4 spear-gnolls run to lure you to the pits); fight them vat-side, a shove into a vat is fast | Roll in rendering-pit musk (nose-hunters miss you; social penalty in towns for days); at night 20 sit in the Hollow: avoid | Cairn gift (carcass or coin) passes the scouts; Mboa's carriers talk when no daughter is near; Old Tally trades knowledge for a told death |
| B | Galleries, daughters in side passages. Killing in the birthing den turns every gnoll on the road hostile for good. Boss: Packmother | Mboa sleeps by the shaft and hears you: bribe or avoid; adit noise brings the roof down (hazard, or a distraction); the breach is an unguarded way out | Audience on the hide-bed: three asks (rein in the Red Daughters, expose the heir's trade, lift the bounty). Gnoll laughter topic |
| C | Toll-house: 6 Assay toughs. Narrows: Toll-Breakers on the cliffs (fighting under rocks is bad) | Forge a receipt; drovers' camp cover; goat path `:` round the bridge | Pay (stamped receipt, or pay twice); argue the rate; Toll-Breakers wave drovers through: join a train |
| S | Peace-bound: steel inside the markers draws the guard. The noon duel on the Level is the only fight | Hollow Market, Gods' Alley, the hostages' drain; every watcher is an agent | Everything: market, factions, debts, claims. The dungeon's main talking setting |
| D | Fight in the quarry cuts, the mine, or at night; open field loses at Tier I (heavy infantry) | Pay-day muster is crowded with strangers: easiest walk in; the burn-ground is unwatched | Treat the Debt as real: patience; call it fiction: lose it. Mud pits: a stranger may wrestle; win and the soldiery remembers |
| D2 | Overseers and slavers in the galleries; armor king | Steal the pen-sergeant's key; slaves know the old shaft | Umezi plans a break: join it (revolt) |
| E | Barracks (200 bunks): do not. Fight Islag at the pit only | Jar-rooms unwatched (sacred); moat culvert under the counting-house | Hilth loves a correct sum; read the 9741 contract aloud; Islag: money or sword |

Ways through (all three per area): A cairn gift / musk / fight the bait. B audience / adit side tunnels / boss. C paid receipt / forged receipt and goat path / fight both houses. S none needed (hub); buy, bargain, duel. D muster / pay-day crowd / quarry cuts. D2 revolt / key theft / fight. E pit duel / culvert / counting-house.

## Kalavar (OVERWORLD §8; flags `kalavar_freed`, `kalavar_duel_won`)
`start.yaml` `kalavar`: orc sellsword, joins for 150 gold, `kalavar_freed` or `kalavar_duel_won`; nothing sets the flags. Proposal: he sits in a cage at the mud pits (D5; "slave pits" in the archive notes: cages and chain posts behind the rock spine), an unpaid orc, tag stripped. The recruit square moves from bz_7_9 [54,57] to the cage (3.6 or phase 5 job, not now).

| Route | How | Flag |
|---|---|---|
| Bought out | pay 150 to the pay-table clerk at the muster ground (D7) or Hilth in E5; already the recruit `fee` | none (gold branch of `join`) |
| Pit duel | beat the pit champion in the mud pits (fatal duel, `orcCenturion` stats; no yield rule needed); winning transfers Kalavar's paper. Encounter `flags: [kalavar_duel_won]` (same pattern as `boss` -> `cellars_cleared`) | `kalavar_duel_won` |
| Freed | cage as `kind: locked` with `key: pit_key` (the pen-sergeant carries it) or `forceTn`; opening sets the flag | `kalavar_freed` (unsure a locked `alt` can set a flag: check `src/game` before building) |

Freed and duel routes cost standing with `orc_company` (unsure: duel may raise it instead, "a pit duel won"). The bought route is clean.

## Reused
- `orc_castle` -> E: redraw bigger. Keep gate hall, barracks, armoury, mess; the throne hall becomes the Warlord's hall. Drop emperor, prophet, emissaries (not in the bible). Add jar-rooms, counting-house, pit, factor's house, moat, culvert. Keep `S` stairs to bz_7_9.
- `orc_mines` -> D2: keep map, pens (`G` sets `slaves_freed`), overseers, old shaft `D`. Add pen key, Umezi, the revolt.
- `bz_7_9` ground: kept. Overlay adds camps, mud pits, burn-ground, muster ground, valley-born hovels.
- Tilesets `orc_castle`, `orc_mine` serve D, D2, E.
- Flags kept: `slaves_freed`. Retire `orc_emperor_dead` (Ruling 4). Quests `slave_road`, `arvir_bargain` (AUDIT): redraw to D2 and E.

## Monsters and NPCs
M = heroes for an even fight (`tools/tiers.js`: tier 1 .35, 2 .6, 3 1, 4 2, 5 3.5). Targets, not measured. "data" = new `monsters.yaml` entry on existing art. No gnoll monster exists yet, only art.

| Who | Id | Sprite (have / need) | Target M |
|---|---|---|---|
| Gnoll scout | `gnollScout` (data) | have `gnoll` | 0.35 |
| Red Daughter (spear) | `gnollDaughter` (data) | have `gnoll` | 0.6 |
| Carrier (male, unarmed, talks) | `gnollCarrier` (data) | have `gnoll`, tint | 0.35 |
| Packmother Mouzriira | `gnollPackmother` (data) | have `gnoll-white` at 1.25 (stand-in). Need (optional): huge old gnoll, grey muzzle, one milky eye | 2 |
| Gaasthoug, Iirajou | `gnollDaughter` variants / NPC | have `gnoll`, tinted | 1 |
| Old Tally, Mboa | NPCs | have `gnoll` scaled and tinted. Need (optional): tiny ancient gnoll, cords on fingers | n/a |
| Assay tough | `assayTough` (data) | have `wolfpack-bandit`, grey tint | 0.6 |
| Toll-Breaker rider | `tollBreaker` (data) | have `hooded-knight`, `thief` | 0.6 |
| Kasra Bet | NPC | have `warrior-woman` | 1 |
| Orc slaver | `orcSlaver` | have `orc-brute` | 0.35 |
| Orc legionnaire | `orcLegionnaire` | have `orc-brute` | 0.6 |
| Centurion, pit champion | `orcCenturion` | have `orc-mail` | 1 |
| Islag | `orcWarlord` recast, art `orc-emperor` (Ruling 4) | have | 2 |
| Hilth, factor Ilu Jamar | NPCs | have `ambassador`. Need (optional): old orc in spectacles holding a ledger | n/a |
| Favzhil, valley-born | `orcLegionnaire` variants; youths `lorc` | have | 1 / 0.35 |
| Kalavar | recruit | have `orc-warrior` (animated, ledger) | n/a |
| Umezi, froglok slaves | NPCs | have `froglok-plain`, `krump` | n/a |
| Drovers' stock, griffon skeleton | props | have `horse`, `bison`, `goat`, `griffon` | n/a |

Sprite needs: 0 blocking, 3 optional (Mouzriira, Old Tally, Hilth), each with a stand-in above. Assay tough is a tint, not a need.

## Art (never create_character)
Tilesets in hand: `orc_castle`, `orc_mine`, `lakeland`; cinder cave floors for the warrens. Sharjavar kit: human, High Road frontier (`ART.md` 11). Props wanted, stand-in in brackets: boiling vat [cauldron], tallow trough [barrels], bone heap [rubble], kiln [brazier], drying rack [rack], ash-jar shelves [barrels], pay-table [maptable], toll gate [a gateway object], milestone shrine [standing_stone], gallows [new prop]. Knotted cords: note text only. No new animation.

## Quests and flags
Exist: `slaves_freed`, `orc_emperor_dead` (retire), `kalavar_freed`, `kalavar_duel_won`. Proposed: `cairn_paid`, `den_audience`, `toll_paid_third_stone`, `receipt_forged`, `quarry_revolt`, `contract_read`, `pit_won`, `pit_key`, `high_road_war` (stub; the war is a later arc). Quests proposed: "Sealed escort" (S, Tier I), "The Debt" (E), "Quarry break" (D2), "Gnoll ears" (A, the Crown's bounty). Factions: `orc_legion` -> `orc_company`; add `gnoll_pack`, `assay` (Ruling 9).

## Sims: tiers.js --enc, crawl.js, pace.js (≈ a day an area)
Once data exists (encounter ids as authored; placeholders in angle brackets):
```
node tools/tiers.js gnollScout gnollDaughter gnollCarrier gnollPackmother assayTough tollBreaker orcSlaver orcLegionnaire orcCenturion orcWarlord --n 24
node tools/tiers.js --enc hr_warrens/<bait> --enc hr_den/<packmother> --enc hr_narrows/<toll> --enc orc_mines/overseers --enc orc_castle/warlord
node sim/crawl.js hr_den orc_mines orc_castle --n 30 --party 3 --metrics
node sim/crawl.js hr_den orc_mines orc_castle --campaign --party 3
node tools/pace.js hr_den
node tools/pace.js orc_mines
node tools/pace.js orc_castle
```
Overlays (A, C, D) are open ground: `crawl.js` and `pace.js` take places; unsure they accept an overworld slot. If not, sweep doors only and check overlays by `--enc` and walking. Targets: a party of 3 clears A with one rest; B at L4+; E at L5 by pit or culvert, not the barracks. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps - [x] data - [x] art (stand-ins) - [x] tiers - [x] crawl - [x] pace - [x] tests, validate - [x] screenshots - [ ] user played

## Built (branch `high-road-pass`, 2026-12-05)
| Area | Where | How |
|---|---|---|
| A | layout site `hr_warrens` (stamp 26 × 24, bz_7_10 west), cairn path off the Narrows | cairn scouts (parley `cairn_scout`: coin, carcass, laughter -> `cairn_paid`), musk (`musk`), thorn-blind, vats (trap `pit` stand-in), Hollow (dusk/night), Old Tally, kilns, down-shaft `H` -> B, raid mouth `R` |
| B | place `hr_den` (52 × 44, orc_mine tiles) | Mboa, carriers (docile), Iirajou + list (`heir_trade_found`), birthing den (`den_massacre`: gnoll factions -100/-60), Packmother (parley; `den_audience` stands the den down), marrow-hall, adit roof trap, breach `B` <-> `mill_cellars` `K` |
| C | `high_road` pass rooms and marks (Cyrillic letters) | Mir Well (Tobi, drover: train -> `toll_breakers_wave`, forged receipt), Third Stone, toll-house (clerk: pay / argue -> `toll_paid`; toughs; strongroom), Narrows, tower (Kasra Bet; schedules) |
| S | layout site `sharjavar` (stamp 7 × 16 on the pass widening), town record `sharjavar` | six doors (inn, Assay, Hollow Market, Gods' Alley, Marshal, the Level); Kesvar Daap, Tarat Kel, Ilisar Kas; Charter Board; gallows |
| D | layout site `orcs` (stamp 40 × 28) | Camp in its moat (gate `G`, culvert `C`), mine `M`, quarry (Umezi: `quarry_revolt`), pens note, mud pits (champion -> `kalavar_duel_won`, +15), Kalavar's cage (`pen_key`; `kalavar_freed`, +10), hovels (Favzhil), muster ground, burn-ground, Debt-Gate (collector: pay -> `debt_gate_paid` stands the valley down) |
| D2 | `orc_mines` (map kept) | pen-sergeant (drops `pen_key`); pens a lock (key, pick, force, or Umezi's signal) -> `slaves_freed` |
| E | `orc_castle` redrawn 56 × 48 | barracks, armoury (company plate), Warlord's hall (Islag, parley), sealed stair (note), jar-rooms, counting-house (Hilth, parley; iron box -> `contract_9741`), pit (`pit_challenge` -> duel, +25), yard, factor's house (Ilu Jamar, letters) |

Engine: a lock's `sets`/`standing` on opening; an `alt`'s `standing`; an encounter's `standing` on a win (DATA.md).
Quests: `packmother_asks`, `quarry_break`, `the_debt`. Factions: table below. Kalavar at bz_7_9 [11, 29], by the cage.

Not built (open): musk's town penalty; goat path round the bridge; the gorge and toll bridge; Weighing Night and Level duels; quests "Sealed escort", "Gnoll ears"; the Red Daughters' run reaches A, not Karvar's pens; a vat hazard (pit stand-in); one-on-one duels (the pit is party v Islag); Islag's "money" route; Arvir left the valley (`arvir_bargain` unreachable).

## Rulings (the user, 2026-12-05; defaults unless noted)
| # | Item | Ruling |
|---|---|---|
| 1 | Warrens site | A at the pass's south end; goat trail down toward Karvar. |
| 2 | Breach | stairs link B9 -> Karvar cellars; no walked tunnel. |
| 3 | Sharjavar | ~20 × 6 strip at street scale. |
| 4 | Orc cast | Islag = `orcWarlord` (art `orc-emperor`, tier 4); Kalavar keeps `orc-warrior`; `orcEmperor`, `orcProphet` dropped; `orcEmissary` becomes Hilth. |
| 5 | Kalavar | cage at the mud pits; three routes; duel v a pit champion. |
| 6 | Vats | `terrain: pit` stand-in until melee adds a vat hazard. |
| 7 | Free routes | **gain** `orc_company` standing, both (story tuning later). |
| 8 | Footprints | keep. **Departure:** the bible's coordinates put Umu, Sharjavar and the orc valley within ~50 squares; A + C + D at full size run ~200 squares of road and would push Sharjavar and the valley ~150 squares off their points. Overlays keep each plan's numbered layout, scaled to the land between the sites (A ≈ 0.5, C ≈ 0.4, D ≈ 0.5). Doors (B, D2, E) keep full size. Pace sim decides if they grow. |
| 9 | Factions | **one per leader** (table below). |
| 10 | F, the War | deferred. |
| 11 | Overlay sims | doors swept by `crawl.js`; overlays by `--enc` and walking. |

| Faction id | Leader | Bible group |
|---|---|---|
| `old_den` | Packmother Mouzriira | gnolls: the Old Den |
| `red_daughters` | Gaasthoug | gnolls: the Red Daughters |
| `carriers` | Mboa | gnolls: the Carriers |
| `heirs_trade` | Iirajou | gnolls: the heir's trade (secret) |
| `orc_company` | Warlord Islag | orcs: the Company (was `orc_legion`) |
| `the_ledger` | Paymaster Hilth | orcs: the Ledger |
| `valley_born` | Captain Favzhil | orcs: the Valley-Born |
| `assay` | Kesvar Daap | Sharjavar: the Assay |
| `toll_breakers` | Kasra Bet | the Narrows |
| `marshals_office` | Marshal Tarat Kel | Sharjavar |
| `crowns_factor` | Factor Ilisar Kas | Sharjavar (Barjiy) |
