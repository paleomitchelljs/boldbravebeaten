# Overworld layout (phase 1)

Draft 2026-11-29. §2 done; rest waits on §1.

Slot `bz_<row>_<col>`: row ⌊(22.5 − lat)/5⌋, col ⌊(lon + 117.5)/5⌋; 40 × 40 squares (8/°, ≈14 km a square).
[x,y] from the slot's NW corner.

## 1. Rulings

| # | Question | Recommendation |
|---|---|---|
| D1 | Scale | Keep 40. Overworld = travel layer: outdoor step costs `game.travelStepMinutes` ≈ 20. Sites open onto walking-scale local maps (towns 100-120, dungeon areas 40-90). If slots crowd (bz_5_2, bz_2_7): 60, no more. |
| D2 | Start | Isdi. Zhomelonga and Iitanii later as New Game options. |
| D3 | Shiwgoiwo | Retire. Its green -> Karvar outskirts. Home and respawn -> Isdi. |
| D4 | Sarnak fort on Eyenuma | Recast as raided froglok ruin Chejeumu (bz_5_10), sarnak raiders, Tier I-II. |
| D5 | Spectres' island | Drop. Spectres -> Ngoumigami's Dune Town. |
| D6 | High pass canyon | Re-route onto the High Road: Karvar -> Third Stone -> Sharjavar -> orc valley -> Eyenuma. |
| D7 | Minotaur labyrinth | Move to bz_4_9. Old gorge -> the Frost Line (Tsitnii -> ice fortress). |
| D8 | Hero names Jabiku, Spawnee clash with bible villains' names/sprites | Rename the heroes; recolour the villains. |
| D9 | City ids/names | Keep ids. Display names: Migbo, Iitanii, Isdi. Muawea a menu town. Temple maze "The Maze". |

## 2. Site register

### Cities (walked)
| Place | Lon, lat | Slot [x,y] | Now | Action |
|---|---|---|---|---|
| Zhomelonga | -80.25, 13.75 | bz_1_7 [18,30] | site, walked | keep |
| Sozhozengo | -84.75, 14.75 | bz_1_6 [22,22] | — | add |
| Numbagagu | -77.75, 10.25 | bz_2_7 [38,18] | — | add |
| Iitanii | -102.75, -4.75 | bz_5_2 [38,18] | menu (`burbuma_city`) | rename |
| Edhavab | -105.25, -14.25 | bz_7_2 [18,14] | — | add |
| Insoma | -105.25, -4.75 | bz_5_2 [18,18] | — | add |
| Muulautlu | -107.75, -13.25 | bz_7_1 [38,6] | — | add |
| Isdi | -73.75, -19.75 | bz_8_8 [30,18] | menu (`barjiy_city`) | start; rename; walk first |
| Sharjavar | ≈ -70, -16.5 | bz_7_9 [20,32] | — | inside dungeon 1 |
| Ixiumu | -66.25, -11.75 | bz_6_10 [10,34] | — | add |
| Moelra | -87.75, -24.75 | bz_9_5 [38,18] | — | add |

### Towns and villages (menu)
| Place | Lon, lat | Slot [x,y] | Now | Action |
|---|---|---|---|---|
| Karvar | -73.25, -21.25 | bz_8_8 [34,30] | — | add; Shiwgoiwo green and mill cellars here |
| Umu | -70.25, -18.25 | bz_8_9 [18,6] | — | add |
| Tsitnii | -79.25, -21.75 | bz_8_7 [26,34] | — | add |
| Nombangom | -88.25, -15.25 | bz_7_5 [34,22] | — | add |
| Shezheua | -81.75, 11.75 | bz_2_7 [6,6] | — | add |
| Ighumu | -76.25, 9.25 | bz_2_8 [10,26] | — | add |
| Muzhelula | -71.25, 6.75 | bz_3_9 [10,6] | — | add |
| Muawea | -93.75, 10.25 | bz_2_4 [30,18] | menu (`muawi_city`) | keep |
| Migbo | -107.75, -23.75 | bz_9_1 [38,10] | menu (`emagshir_city`) | rename |
| Kajam | -106.25, -23.75 | bz_9_2 [10,10] | — | add |
| Chirtavi, Jisrau, Sutan | -101.25 -6.75; -101.25 -8.25; -98.25 -10.75 | bz_5_3, bz_6_3 | — | add |
| Kherba | -102.75, 1.25 | bz_4_2 [38,10] | — | add |
| Oumorigo | -111.75, -5.25 | bz_5_1 [6,22] | — | add |
| Udhavab, Esana, Biyiniy, Teten, Molagago, Numbazimu, Beshwes, Benijim, Dummar, Nambawia, Yumbazhane, Mozhimonyo, Eimouch | | | — | 1.3: coordinates; hamlet or map name |

### Dungeons
| # | Dungeon | Lon, lat | Slot [x,y] | Now | Action |
|---|---|---|---|---|---|
| 1 | High Road pass | -71..-69, -19..-14 | bz_8_9 [16,8] – bz_7_9 [20,16] | orc castle, slaver caves (bz_7_9 [15,17]) | D6; add warrens, Third Stone |
| 2 | Exeomo mine | -76.25, -5.75 | bz_5_8 [10,26] | site, `ember_*` | keep; re-theme |
| 3 | Ice fortress | -79, -17.5 | bz_8_7 [28,0] | — | add (D7) |
| 4 | Lost temple | -92.5, -8.5 | bz_6_5 [0,8] | `temple_*` at bz_6_9 | move door |
| 5 | Labyrinth | -68.5, -1.0 | bz_4_9 [32,28] | gorge bz_7_7 | move (D7) |
| 6 | Drowned Ingouma | -66.25, -4.5 | bz_5_10 [10,16] | — | add |
| 7 | Ngoumigami | -108.25, -12.75 | bz_7_1 [34,2] | — | add (D5) |
| 8 | Shegambea | -73.75, 10.25 | bz_2_8 [30,18] | — | add |
| 9 | Inggomi | -106.75, -4.75 | bz_5_2 [6,18] | — | add |
| 10 | Ritromgago | -81.8, 9.8 | bz_2_7 [6,22] | — | add |
| 11 | Ihizingo | -107.25, -2.25 | bz_4_2 [2,38] | — | add |
| 12 | Salted fields | -97, -1.25 | bz_4_4 [4,30] | — | add |
| | Ibrati tomb | -93.2, -2.2 | bz_4_4 [34,38] | — | add |
| | Nombangom catacombs | -88.25, -15.25 | bz_7_5 [34,22] | — | door in Nombangom |
| | Salt caves | -82.4, 10.1 | bz_2_7 [1,19] | — | add |
| | Omomi | -108.75, -3.25 | bz_5_1 [30,6] | — | add |
| | Karvar cellars | -73.25, -21.25 | bz_8_8 [34,30] | `mill_cellars` | move (D3) |
| | Nsouga camp-town | moving | bz_6_5/bz_7_5 | — | needs a moving-site rule |
| | Chejeumu | -66.25, -7.25 | bz_5_10 [10,38] | `sarnak_fort` | recast (D4) |

### Marks
- Eldest's lair, Eirenoumbe (-64.75, 0.75, bz_4_10): seen, not entered.
- Ruins named: Esheumu (-74.75, 8.75), Izhu (-72.75, 8.75), Omoumu, old Umu.
- Names: Eyenome, Eyenuma, Exeomo caldera, Southern Range summit.

## 3. Settlement tiers
- Walked: the 11 cities. Order: Isdi, Zhomelonga, Iitanii, then by dungeon.
- Menu town: gate stamp; inn, shop, temple, trainer, factions.
- Village/hamlet: props, green, inn or well.
- [ ] Tier and stamp (size, culture) for every name in §2.

## 4. Roads
- High Road: Isdi – Karvar – Umu – Third Stone – Sharjavar – orc valley – Eyenuma – Ixiumu.
- Hegemony: Zhomelonga – Sozhozengo – Shezheua – Numbagagu – Ighumu; barge Zhomelonga – Numbagagu; Numbagagu –
  Ritromgago; east to Muzhelula, Shegambea.
- Plain: Iitanii – Insoma – Oumorigo; Iitanii – Chirtavi – Jisrau – Sutan – Edhavab; Iitanii – Kherba.
- Coast: Edhavab – Muulautlu – Migbo – Kajam – Moelra.
- Goblin Wastes, Southern Range: trails only.

## 5. Terrain to add
| Region | New class |
|---|---|
| Hegemony, Goblin Wastes | cenotes, sinkholes |
| Dragon-Fortress Plain | salted fields |
| Free Cities | coastal dunes; Naarar salt flats |
| Southern Range | the White's winter (summit, Frost Line) |
| Barjiy, High Road | thornscrub hills |
| Ibrati tomb | green glass (site stamp) |

## 6. Levels
Distance to the nearest starting city. Dungeon tiers (bible §8) set their places' levels; land around takes area 1's.

## 7. Entrances
| Site | Square | Road | Opens on | Second way in |
|---|---|---|---|---|
| (fill after D1-D7) | | | | Karvar cellars -> Deep Den; Ingouma deep -> Tithe Road; salt caves -> Ritromgago |

## 8. Followers
All heroes shown at New Game; the rest wait at home. Start ring (Isdi, Karvar) holds three.

| Hero | Home | Condition |
|---|---|---|
| Beren | Isdi | free |
| Lorc | Karvar | free |
| Cyrus | Sharjavar | free, or Assay debt settled |
| Kalavar | orc camp | bought out, pit duel, or freed |
| Crusader | Iitanii, Ibrati Lodge | Lodge standing |
| Jadier | Zhomelonga | free |
| Jabiku | D8 | D8 |
| Spawnee | Ixiumu (D8) | free |
| Tevax | trial only | — |

Later: heroes found in the world (Arvir, orc slave pen).

## 9. Keep slots
`keep: true` slot copied through regeneration; hand edits as layout overlays, not output edits.
