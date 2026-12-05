# Karvar cellars
Status: ruled 2026-12-05 (defaults); built 2026-12-05 (branch `karvar-cellars`). Bible: `dungeons_road_wastes.md` "Smaller perils", "The cellars under Karvar"; "The High Road pass" area B ("The Deep Den", rooms 8-9: the run and the breach); `cities_southeast.md` Karvar mentions.

Tier I. Whole dungeon 40 × 40 squares (bible). Door in Karvar at bz_8_8 [54,48] (§7; a door in the town cluster). Lizard cellars of the cleared town Beitijava under human Karvar: a small clearance, sealed rooms, walled-in dead. Smugglers hold the front, the gnolls' Deep Den has broken in at the back.

## Areas
Levels: §6 (Tier I = L1-3; area 1 = L1).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. Mill store | I (L1) | 22 × 19 (as built) | `mill_cellars` (rename "Karvar cellars"; id kept) | yes: redraw | smugglers (6 in 3 groups), the captain, a fence's runner | the captain at his ledger, "not surprised" (existing text); the bricked arch |
| 2. The sealed rooms | I (L2) | 26 × 22 | `karvar_shrines` | new | walled-in lizard dead: ghosts (peaceable), lizard skeletons (guards of the oldest room) | the names: a mother-ghost asks for her children by name; family-lists on the shelves |
| 3. The breach | I (L3) | 16 × 12 | `karvar_breach` | new | Red Daughters' raiders (2-3), a carrier | the gnolls' tunnel through the cellar wall; rubble, a loose roof |

3 areas. Reused: 1 (`mill_cellars`). New: 2. Sum of footprints ≈ 22×19 + 26×22 + 16×12 fits inside 40 × 40 (stacked as joined maps; they need not tile).

## Entrances and links
| From | To | How |
|---|---|---|
| Karvar street (mill door) | 1 | `<` stairs, existing (`to: karvar`; existing link requires `knows_mill`: keep as a rumour gate, or drop) |
| 1 | 2 | a bricked arch in the store's north wall: forced (`forceTn`), key from the captain, or a smugglers' hole |
| 2 | 3 | the oldest sealed room's wall, broken from outside by gnolls |
| 3 | `hr_den` B9 | stairs; the way into the Deep Den (High Road B) and out; unguarded by Karvar |
| 3 | Karvar cattle pens | the Red Daughters' run (B8) opens at a mouth near the pens (one-way from inside) |

## Three settings
| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | Aisles between crate stacks: armor beats clubs and knives; 6 smugglers, joiners within earshot. Clear = `cellars_cleared` | Sentry `g` on timed rounds; crates cover; skip the store by the smugglers' hole to 2 | Cutthroats standing 10+: back-door buyer; 60: safe passage. Corvin buys or sells the way in. Or tell the Watch: Hollis/Irit Malo wants it stopped |
| 2 | Skeleton guards fight like the dead: armor and maces; the ghosts only drain (touch passes armor) and swords pass through them. Only disturbed ghosts (shrine looted, lists taken) turn hostile; unsure how a party without magic hurts one (Ruling 3) | Ghosts notice noise, not sight: walk the aisle, take the lists from shelves quietly (`lists_taken`), leave by the breach | Give the right names from the lists: the ghosts rest (`names_given`), and open the sealed doors for you. Wrong names: they ask again |
| 3 | Tunnel narrows: armor wins; 2-3 spear-gnolls and a carrier | Gnolls hunt by nose: musk from the warrens (High Road A) hides you; or dodge the roof (noise collapses it) | Gnoll laughter topic; carcass gift; the carrier (Mboa's man) guides you to the Den or out |

Ways through: 1 clear / hole / buy or Watch. 2 skeletons and avoid ghosts / quiet aisle / names. 3 fight / musk / gift or guide.

## Reused
- `mill_cellars` map (22 × 19, one open hall, a lower block, stairs `<` at lower right) is area 1: widen to the bible's cellar look (alcoves, sealed doors), keep crates, barrels, boss spot `B`, chest `H` (`smuggler_cache`, tn 8). Add the arch.
- Encounters `guards`, `storeroom`, `boss` (flag `cellars_cleared`); wandering smugglers.
- Quest `smuggler_cellar` (Hollis wants it stopped, Corvin wants it left alone; flags `cellars_cleared`, `told_hollis_cellars`): keep, redraw names (AUDIT: `captain_hollis`, `sly_corvin`, `wren_urchin`, `old_dagmar` -> Karvar's Watch or drop).
- Factions `town_watch` ("Karvar Watch"), `cutthroats`: keep.
- Tileset `orc_mine` is the current cellar look; bible: Pixel Crawler cellar tiles (check `tilesets.yaml`; stand-in `orc_mine`).

## Monsters and NPCs
M: tier 1 .35, 2 .6, 3 1, 4 2 (`tools/tiers.js`). Targets, not measured.

| Who | Id | Sprite (have / need) | Target M |
|---|---|---|---|
| Smuggler | `smuggler` | have (`rogue` kind, tinted; no `art:` key) | 0.6 |
| Smuggler captain | `smugglerBoss` | have | 1 |
| Lizard skeleton | `lizardSkeleton` (data) | have `lizardfolk-skeleton` | 1 |
| Ghost (hostile form) | `ghost` | have (`bone-wraith`, tint) | no tier set; L3 |
| The mother-ghost (named NPC, non-combat) | NPC | have `spectre` art on an NPC (not the L15 monster); alt `bone-wraith` | n/a |
| Red Daughter raider | `gnollDaughter` (data, defined in `high_road_pass.md`) | have `gnoll` | 0.6 |
| Carrier | `gnollCarrier` (data, same) | have `gnoll` | 0.35 |
| Corvin, Watch captain | NPCs | have `rogue`, `knight` | n/a |

Sprite needs: 0.

## Art (never create_character)
Tileset: `orc_mine` stand-in; wanted: Pixel Crawler cellar tiles (bible). Props wanted, stand-ins in brackets: household shrine [altar], family-list shelf [chest or note], bricked arch [locked door], bone heaps [rubble], loose roof [rubble], shrine lamps [brazier]. No new animation.

## Quests and flags
Exist: `cellars_cleared`, `told_hollis_cellars`, `knows_mill` (gate on the town link), quest `smuggler_cellar`.
Proposed flags: `names_given` (ghosts rest), `lists_taken` (family-lists carried off), `shrines_looted` (ghosts hostile), `breach_open` (the gnolls' tunnel unblocked), `breach_rubbled` (the council fills it). Proposed quests (bible hooks, one line each): "Family-lists" (the Free Lizards' cell wants the lists as proof of the clearance); "Fill the cellars" (the council wants rubble; it ends the dungeon: ruling 4). Faction for the cell: none in `factions.yaml` (Ruling 2).

## Sims: tiers.js --enc, crawl.js, pace.js (≈ a day an area)
```
node tools/tiers.js smuggler smugglerBoss lizardSkeleton ghost gnollDaughter gnollCarrier --n 24
node tools/tiers.js --enc mill_cellars/guards --enc mill_cellars/storeroom --enc mill_cellars/boss --enc karvar_shrines/<skeletons> --enc karvar_breach/<raiders>
node sim/crawl.js mill_cellars karvar_shrines karvar_breach --n 30 --party 3 --metrics
node sim/crawl.js mill_cellars karvar_shrines karvar_breach --campaign --party 3
node tools/pace.js mill_cellars
node tools/pace.js karvar_shrines
node tools/pace.js karvar_breach
```
Targets: a party of 3 at L1 clears area 1 with one rest; area 2 is a talking and sneaking area (ghosts excluded from the crawl; skeletons only); area 3 at L2-3. Results to `sim/FINDINGS.md`. The Deep Den side is swept in `high_road_pass.md`.

## Checklist
- [x] maps - [x] data - [x] art (stand-ins) - [x] tiers - [x] crawl - [x] pace - [x] tests, validate - [x] screenshots - [ ] user played

## Built (2026-12-05)
| Area | Place | What |
|---|---|---|
| 1 | `mill_cellars` ("The Karvar Cellars"), map kept | bricked arch `A` (lock: `cellar_key` from the captain's loot, tn 12, force 13) -> `N` stairs to 2; breach `K` moved to 3; `knows_mill` gate dropped |
| 2 | `karvar_shrines` 26 × 22, new | six sealed rooms off a hall; shrines, urns, bones, idol, lamps; family-lists (`lists_read`); mother-ghost NPC (`spectre` art; read the names -> `names_given`, free_lizards +15); ghosts (`docile`, peace `names_given`); one lizard skeleton guarding the oldest room (`shrine_offerings`); broken back wall `X` -> 3 |
| 3 | `karvar_breach` 16 × 12, new | gnoll tunnel: raiders (`gnollDaughter` + `gnollScout`, peace `den_audience`/`musk`), a carrier NPC, loose-roof trap; `D` <-> `hr_den` `B` |

Also: faction `free_lizards`; monster `lizardSkeleton` (tier 3, M 1.3; one per room); captain renamed Warden-Captain Irit
Malo (id `captain_hollis` kept). Not built: cattle-pen tunnel mouth; ghosts turning hostile on looting (`shrines_looted`);
quests "Family-lists", "Fill the cellars"; Pixel Crawler cellar tiles.

## Rulings (the user, 2026-12-05: all defaults)
1. Breach: a stairs link between area 3 and the Den's B9 (and a tunnel mouth by the cattle pens). It is an early path into a Tier II area for a Tier I party. Default: open from the cellar side, the Den side warns (musk, bones, laughter) at the door. Two-way, or gnolls collapse it behind you?
2. The Free Lizards' cell: new faction (`free_lizards`), or fold into an existing one (`hegemony_dissidents`)? Bible names the cell, no leader (unsure). Default: new, standing only, no leader.
3. Ghosts. `ghost` blurb: swords pass through it. A party with no magic cannot hurt one. Default: ghosts hostile only if disturbed, and avoidable, so no counter is forced. OK, or give a mundane way (silvered, salt, shrine lamps)?
4. The council's rubble versus the Free Lizards' lists: both are legitimate; filling the cellars ends the dungeon (shrines gone, bones buried). Default: both allowed, flags decide, one night's rest before the council acts. OK?
5. Watch captain: rename `captain_hollis` to the bible's Warden-Captain Irit Malo (Karvar Gate), or keep Hollis? AUDIT says "Karvar's watch or drop". Default: rename.
6. The mother-ghost with the `spectre` art (non-combat NPC). OK, or `bone-wraith`?
7. `knows_mill` gate on the Karvar door: keep (rumour) or drop (open door, since the cellars are Isdi's first Tier I ring)? Default drop; a door in the town is found by walking.
8. Footprint: bible gives 40 × 40; the three planned maps are smaller and joined. Accept?
