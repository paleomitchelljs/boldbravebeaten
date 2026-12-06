# Content audit v the bible (World 1.10)

2026-11-29. Every world item in `data/` against `notes/bible/` (brief §4-§9, `drafts/`). Verdicts: **keep**, **rename**,
**redraw** (same slot, new content), **drop**. Done in phases 3-5; step named. The bible wins.

## Places (`places.yaml`)
| Id | Name now | Verdict | To | Step |
|---|---|---|---|---|
| `stonebridge` | Shiwgoiwo | drop (D3) | green -> Karvar outskirts | 3.1 |
| `mill_cellars` | The Old Mill Cellars | redraw | Karvar cellars; breach to the Deep Den (High Road B) | 3.3 |
| `sarnak_fort` | The Fortress on the Lake | redraw (D4) | Chejeumu, sarnak raiders | 5 |
| `orc_castle` | The Orc Castle | redraw | High Road E, the Camp (Warlord, pit duel) | 5 |
| `orc_mines` | The Slaver Caves | redraw | High Road D, the orc valley quarry | 5 |
| `temple_court` | The Temple Court | done 2026-12-05: dropped; T1 on the overworld (site `temple`) | Lost temple T1, Ntaba court | 3.3, 5 |
| `temple_sewer` | The Sewers | keep, redraw | T2 | 5 |
| `temple_maze` | The Labyrinth | rename (D9) | "The Maze", T3 | 3.5a |
| `temple_palace`, `_up`, `_stair`, `temple_wall` | Palace, wall | done 2026-12-05: `_up`, `temple_wall` dropped; rest kept, relinked | T4 | 5 |
| `temple_ritual` | The Ritual Chamber | keep, redraw | T5, the Eater | 5 |
| `ember_hall` | The Cinder Hall | redraw | Exeomo area 1, rim and salt floor (Chief Mboa's Cinder Caves) | 5 |
| `ember_warrens`, `ember_barracks`, `ember_jail` | goblin areas | redraw | area 1 Cinder Caves | 5 |
| `ember_kobolds` | The Kobold Dens | redraw | area 2 Galleries, the Pens | 5 |
| `ember_gnomes` | The Gnome Fort | keep (ruled: gnomes stay) | gnomes an exception to the bible | 5 |
| `ember_citadel`, `ember_lake`, `ember_castle` | Giants, lava lake, Inferno Realm | redraw | area 3 Forge-Hall and Lava Lake; efreet Pavur in the Furnace | 5 |
| `ember_pit`, `ember_duct` | Pit, duct | keep | area 2-3 links | 5 |
| `ember_lair` | The Dragon's Lair | redraw | area 4 the Throat, Mutluzhulu the Red | 5 |
| `muawi_city` | Muawea | keep, redraw | menu town (D9); Hill-Port, not lake island | 3.4 |
| `zhomelonga_city` | Zhomelonga | keep | walked | 3.4 |
| `barjiy_city` | Isdi | rename id (D9) | `isdi` | 3.5a |
| `burbuma_city` | Iitanii | rename id (D9) | `iitanii` | 3.5a |
| `emagshir_city` | Emagshir | rename (D9) | Migbo, `migbo` | 3.5a |

## Outdoors (`outdoors.yaml`, `w1-layout.yaml`)
| Item | Verdict | Step |
|---|---|---|
| 74 `bz_*` places | regenerate on the 64 grid (1.6a) | 3.1 |
| Slot names, blurbs | keep where record-named; check against §4 regions | 3.1 |
| Sites `stonebridge`, `wolves`, `dam`, `spectres` | drop (D3, D5); wolves re-tier (3.7) | 3.1 |
| Sites `exeomo`, `temple`, `sarnak`, `orcs`, `labyrinth`, `highpass` | move per §2, §7 | 3.1, 3.3 |
| Sites `zhomelonga`, `muawea`, `iitanii`, `isdi`, `emagshir` | rename per D9; roads per §4 | 3.1 |
| Tarnhold (south vales) | drop: not in the bible | 3.1 |
| Herds: guar, eolambia keep (W1 fauna is reptilian; bible §13) | 3.7 |

## NPCs (`npcs.yaml`)
| Id | Name | Verdict | To |
|---|---|---|---|
| `captain_hollis`, `old_dagmar` | Shiwgoiwo watch | redraw | Karvar's watch (Barjiy) or drop |
| `marta_quill`, `guildmaster_pell`, `brannock` | merchants | redraw | Karvar/Isdi; Assay or Coilship |
| `sly_corvin`, `wren_urchin` | cellars | redraw | Assay fences in Karvar |
| `warden_ysa` | Lantern Order | keep | Lantern Order is bible (§6 17); move to Isdi |
| `gnome_*` (5) | gnomes of the fort | keep | ruled 2026-11-29: dwarves include gnomes; a Mihlin crew hired by the Ring, stranded |
| `arvir_npc` | Arvir | keep | NPC, not playable (ruled 2026-11-29); unplaced, to redraw |
| `citizens.yaml` | citygen placeholders | regenerate per city | 3.4 |

## Quests (`quests.yaml`)
Ruled 2026-11-29 (the user): no holdover quests. Every quest now in `quests.yaml` is rewritten from the bible
(phases 4-5, with each dungeon's plan). Ids may stay where a save needs them.

| Id | Was | Bible source for the rewrite |
|---|---|---|
| `ember_king`, `lost_miner`, `cartographers_legacy` | Exeomo goblin king, gnomes | Exeomo plan: the kobolds' question |
| `smuggler_cellar` | mill cellars | High Road B, the breach into Karvar's cellars; the Assay |
| `slave_road`, `arvir_bargain` | orc raids, Arvir | High Road D-E: the quarry revolt, the Debt-ledger |
| `temple_waters`, `palace_throne`, `old_wound` | Suracayl temple | Lost temple: the cooled clutch-pools, the dais |
| `wolf_pack` | Shiwgoiwo wolves | Barjiy hills encounter, if any |
| `sarnak_scouts` | fortress on the lake | Chejeumu raiders |

## Factions (`factions.yaml`)
| Id | Verdict | To |
|---|---|---|
| `town_watch` | rename | Karvar Watch (Barjiy) |
| `merchants_guild` | drop | Assay, Coilship |
| `cutthroats` | rename | the Assay (local cell) |
| `lantern_order` | keep | §6 17 |
| `grave_cult` | rename | the Patient |
| `wilds` | keep | |
| `suracayl` | rename | Ntaba |
| `cinder_goblins` | keep | bible's Cinder goblins |
| `deep_gnomes` | keep | gnomes ruled in |
| `kobolds`, `fire_giants` | keep | Exeomo |
| `orc_legion` | done 2026-12-05: `orc_company` + `the_ledger`, `valley_born` | orcs of the valley, the Warlord's company |
| `muawi_*` (5) | redraw | Muawea menu town: Hegemony tributary |
| `hegemony_*` (5) | redraw | Hegemony court, Dragon-Temple (Numbagagu), Ring, Black Moon (Kawe) |
| `barjiy_*` (5) | redraw | Barjiy crown (Enmoglo), Assay, Lantern, Patient |
| `burbuma_*` (5) | redraw | Burbuma (Chejnguisi), Ibrati Lodge, Black Moon embassy, Lantern |
| `emagshir_*` (5) | rename | Emagshir colony at Migbo |
| missing | add | Ring of Scale, Patient, Black Moon, Assay, Coilship, Ibrati Lodge, Free Lizards, Sozhozengo, Dragon-Temple, Edhavab, Muulau, froglok realms, Emagrip, Emagad, gnolls |

## Monsters (`monsters.yaml`, names only)
| Ids | Verdict |
|---|---|
| `suracayl*`, `scaleward` | rename: Ntaba lizardmen |
| `gnomeWarrior`, `clockworkGnome` | keep |
| `dreadShaman`, `avatarOfFear` | redraw: temple's Breathing Statues, the Eater |
| `venril` | keep (§7) |
| `orc*` | done 2026-12-05: emperor, prophet dropped; warlord = Islag; emissary = Hilth (`orcPaymaster`) |
| `sarnak*` | keep: Chejeumu, Muulau |
| `minotaur*` | keep: labyrinth |
| `fireGiant*`, `efreeti`, `efreetLord`, `koboldKing` | keep; koboldKing -> Thouga-Aama |
| `chokidai*`, `eolambia`, `guar*` | keep: W1 fauna is reptilian (ruled 2026-11-29; bible §13) |
| `wolf`, `alphaWolf`, `wolfPack`, `beakbear`, `mirageCat*` | off W1: mammals live on Uvue (ruled 2026-11-29). Keep in data; no W1 encounter uses them now; none may. A wolf on W1 is captive or foreign (Wolf Banner) |
| `rat*` | keep: ship rats, cellars only |
| missing | gnolls (Red Daughters, Packmother), maze-lizards, Breathing Statues, the Eater, frost giants, plague dead, werewolves, Namba's lizardfolk wights and the Drowned Sun |

## Rulings asked
- Gnomes: keep (ruled 2026-11-29). Quests: all rewritten (ruled 2026-11-29).
- Fauna: ruled 2026-11-29 (reptiles W1, mammals Uvue).
