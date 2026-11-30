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
| `temple_court` | The Temple Court | redraw | Lost temple T1, Ntaba court | 3.3, 5 |
| `temple_sewer` | The Sewers | keep, redraw | T2 | 5 |
| `temple_maze` | The Labyrinth | rename (D9) | "The Maze", T3 | 3.5a |
| `temple_palace`, `_up`, `_stair`, `temple_wall` | Palace, wall | keep, redraw | T4 | 5 |
| `temple_ritual` | The Ritual Chamber | keep, redraw | T5, the Eater | 5 |
| `ember_hall` | The Cinder Hall | redraw | Exeomo area 1, rim and salt floor (Chief Mboa's Cinder Caves) | 5 |
| `ember_warrens`, `ember_barracks`, `ember_jail` | goblin areas | redraw | area 1 Cinder Caves | 5 |
| `ember_kobolds` | The Kobold Dens | redraw | area 2 Galleries, the Pens | 5 |
| `ember_gnomes` | The Gnome Fort | drop or recast | no gnomes in the bible; recast as Short Freedom holdouts? **ruling** | 5 |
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
| Herds: guar keep; eolambia **unsure** (not in the bible) | 3.7 |

## NPCs (`npcs.yaml`)
| Id | Name | Verdict | To |
|---|---|---|---|
| `captain_hollis`, `old_dagmar` | Shiwgoiwo watch | redraw | Karvar's watch (Barjiy) or drop |
| `marta_quill`, `guildmaster_pell`, `brannock` | merchants | redraw | Karvar/Isdi; Assay or Coilship |
| `sly_corvin`, `wren_urchin` | cellars | redraw | Assay fences in Karvar |
| `warden_ysa` | Lantern Order | keep | Lantern Order is bible (§6 17); move to Isdi |
| `gnome_*` (5) | gnomes of the fort | drop or recast with `ember_gnomes` | **ruling** |
| `arvir_npc` | Arvir | keep | orc slave pen; hero later (§8) |
| `citizens.yaml` | citygen placeholders | regenerate per city | 3.4 |

## Quests (`quests.yaml`)
| Id | Verdict | Why |
|---|---|---|
| `ember_king` | redraw | goblin king -> Chief Mboa; kobolds' question is the bible's hook |
| `lost_miner`, `cartographers_legacy` | drop with gnomes, or recast | gnomes |
| `smuggler_cellar` | redraw | Karvar cellars, Assay smuggling |
| `slave_road` | redraw | orc valley's froglok slaves, quarry revolt |
| `arvir_bargain` | keep, retune | Red, not "the dragon" |
| `temple_waters` | redraw | Suracayl -> Ntaba; the cooled clutch-pools |
| `palace_throne` | redraw | dead shaman -> Breathing Statues, the dais |
| `old_wound` | drop or redraw | sarnak-Suracayl split not in the bible |
| `wolf_pack` | keep, re-place | Barjiy hills; chokidai unsure |
| `sarnak_scouts` | redraw | Chejeumu raiders |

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
| `deep_gnomes` | drop | gnomes |
| `kobolds`, `fire_giants` | keep | Exeomo |
| `orc_legion` | keep, redraw | orcs of the valley, the Warlord's company |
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
| `gnomeWarrior`, `clockworkGnome` | keep stats; gnomes out of W1 (Uvue clockwrights) |
| `dreadShaman`, `avatarOfFear` | redraw: temple's Breathing Statues, the Eater |
| `venril` | keep (§7) |
| `orc*` | keep; `orcEmperor`, `orcProphet` check v the Warlord |
| `sarnak*` | keep: Chejeumu, Muulau |
| `minotaur*` | keep: labyrinth |
| `fireGiant*`, `efreeti`, `efreetLord`, `koboldKing` | keep; koboldKing -> Thouga-Aama |
| `chokidai*`, `eolambia`, `beakbear`, `mirageCat` | unsure: not in the bible; keep as fauna unless ruled |
| missing | gnolls (Red Daughters, Packmother), maze-lizards, Breathing Statues, the Eater, frost giants, plague dead, werewolves |

## Rulings asked
- Gnomes: drop `ember_gnomes` and five NPCs, or recast as kobold holdouts.
- Fauna not in the bible (chokidai, eolambia, beakbear, mirage cat): keep as unnamed-by-bible fauna?
