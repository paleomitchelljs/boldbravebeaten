# Overworld layout (phase 1)

Draft 2026-11-29. §1-§9 done; §1a (1.6a) is code. The bible wins: "keep" below means kept only if it fits.

Slot `bz_<row>_<col>`: row ⌊(22.5 − lat)/5⌋, col ⌊(lon + 117.5)/5⌋; 40 × 40 squares (8/°, ≈14 km a square).
[x,y] from the slot's NW corner.

## 1. Rulings (all ruled 2026-11-29)

| # | Question | Ruling |
|---|---|---|
| D1 | Scale | Open world, walked; no travel layer. Rescale up, simplify geography (§1a). |
| D1a | Slot size | 64 × 64. |
| D1b | Rivers kept | Strahler order ≥ 3; streams dropped. |
| D1c | Outdoor step | 10 s, as indoors. |
| D2 | Start | Choice of all three at New Game: Isdi, Zhomelonga, Iitanii. Each needs a Tier I ring. |
| D3 | Shiwgoiwo | Retired. Green -> Karvar outskirts. Home and respawn = the chosen start city. |
| D4 | Sarnak fort | Recast in place as Chejeumu (bz_5_10), sarnak raiders, Tier I-II. |
| D5 | Spectres' island | Dropped. Spectres -> Ngoumigami's Dune Town. |
| D6 | High pass | Re-routed onto the High Road. |
| D7 | Labyrinth | Moved to bz_4_9. Old gorge -> Frost Line. |
| D8 | Name clashes | Hero Jabiku = the bible's Jabiku, recruitable after Ritromgago. Spawnee stays. Kawe gets a new sprite (user makes it: `ART.md` figures). |
| D9 | Ids | Rename ids and names: Migbo, Iitanii, Isdi; Muawea a menu town; temple maze "The Maze". Save migration. |

## 1a. D1: what it means
- Every place walked at step scale.
- 64 × 64 slots (12.8 squares a degree). Towns and dungeons entered by gate/door onto their own maps.
- The bible's coordinates are the sites'; the terrain gives way to them (ruled 2026-11-29, CLAUDE.md). Move a site
  only for a concrete reason, noted in the layout.
- Simplify the raster: smooth relief, merge small lakes, rivers order ≥ 3, ranges as barriers with named passes,
  regions as broad bands.
- Trim or merge empty slots.
- Slot [x,y] figures in §2 are on the 40 grid: scale × 1.6.
- Settings (1.6a, checked 2026-11-29 on the old sites): `grid.size: 64`, `terrain.streams.strahler: 3`. Result: 74
  places, 13 roads, 44 ways cut, 707 squares flooded (bz_4_4 loses two pieces), 0 falls, 0 cliff misfits. Smoothing:
  none added; the preview reads clean. Apply with 3.1, not before (old sites, `start.yaml` squares on the 40 grid).
- Laid 2026-11-29 (3.1) at the bible's coordinates. Worldgen `fitLand`: water and rock under a stamp and a square
  round it become ground; an island gets a causeway (Ixiumu). Stamps may cross a slot edge (the temple's pyramids
  are in bz_6_4 and bz_6_5). Moved for a reason: Ngoumigami (Muulautlu's cell: outside its west wall). Seven more up to 1.5° for room round their
  houses (2026-12-26): Ighumu, Shezheua, Eimouch, Muawea, Kajam, Inggomi, Namba; slots below are the bible points'. The High Road
  pass runs round the Rain Sea's east shore from Umu to the orc valley.
- Falls: 0 at order 3. Falls need a 0.4 km drop between cells; check after 3.1, lower `falls.drop` if wanted.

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
| Shezheua | -81.25, 10.75 | bz_2_7 [6,6] | — | add |
| Ighumu | -76.25, 8.25 | bz_2_8 [10,26] | — | add |
| Muzhelula | -71.25, 6.75 | bz_3_9 [10,6] | — | add |
| Muawea | -94, 10 | bz_2_4 [30,18] | menu (`muawi_city`) | keep |
| Migbo | -107.75, -23.75 | bz_9_1 [38,10] | menu (`emagshir_city`) | rename |
| Kajam | -105.8, -23.75 | bz_9_2 [10,10] | — | add |
| Chirtavi | -101.25, -6.75 | bz_5_3 [10,34] | — | add |
| Jisrau | -101.25, -8.25 | bz_6_3 [10,6] | — | add |
| Sutan | -98.25, -10.75 | bz_6_3 [34,26] | — | add |
| Kherba | -102.75, 1.25 | bz_4_2 [38,10] | — | add |
| Oumorigo | -111.75, -5.25 | bz_5_1 [6,22] | — | add |
| Udhavab | -103.75, -13.75 | bz_7_2 [30,10] | — | add |
| Esana | -102.25, -12.75 | bz_7_3 [2,2] | — | add |
| Biyiniy | -100.25, -2.75 | bz_5_3 [18,2] | — | add |
| Teten | -87.25, -13.25 | bz_7_6 [2,6] | — | add |
| Molagago | -88.75, -16.75 | bz_7_5 [30,34] | — | add |
| Numbazimu | -90.75, -18.25 | bz_8_5 [14,6] | — | add |
| Beshwes | -71.75, -19.75 | bz_8_9 [6,18] | — | add |
| Benijim | -70.25, -19.75 | bz_8_9 [18,18] | — | add; not in the record: taken as Beitjiir "Small-House" (unsure) |
| Dummar | -70.75, -21.25 | bz_8_9 [14,30] | — | add; record spells it Oummar "King-Wall" |
| Nambawia | -92.25, 11.25 | bz_2_5 [2,10] | — | add |
| Yumbazhane | -85.25, 9.75 | bz_2_6 [18,22] | — | add |
| Mozhimonyo | -83.75, 11.25 | bz_2_6 [30,10] | — | add |
| Eimouch | -84.9, -24 | bz_9_6 [10,14] | — | add |

### Dungeons
| # | Dungeon | Lon, lat | Slot [x,y] | Now | Action |
|---|---|---|---|---|---|
| 1 | High Road pass | -71..-69, -19..-14 | bz_8_9 [16,8] – bz_7_9 [20,16] | orc castle, slaver caves (bz_7_9 [15,17]) | D6; add warrens, Third Stone |
| 2 | Exeomo mine | -76.25, -5.75 | bz_5_8 [10,26] | site, `ember_*` | keep; re-theme |
| 3 | Ice fortress | -79, -17.5 | overlay bz_7_7 / bz_8_7 (centre -79.2, -17.5) | — | built 2026-12-07 |
| 4 | Lost temple | -92.5, -8.5 | bz_6_5 [0,8] | `temple_*` at bz_6_9 | move door |
| 5 | Labyrinth | -68.5, -1.0 | bz_4_9 [32,28] | gorge bz_7_7 | move (D7) |
| 6 | Drowned Ingouma | -66.25, -4.5 | bz_5_10 [10,16] | — | add |
| 7 | Ngoumigami | -108.25, -12.75 | overlay bz_7_1 (centre -109.3, -13.7) | — | built 2026-12-07 (D5: spectres as plague wailers) |
| 8 | Shegambea | -73.75, 10.25 | overlay bz_2_8 (centre -73.9, 9.85) | — | built 2026-12-07 |
| 9 | Inggomi | -105.9, -4.5 | bz_5_2 [6,18] | — | add |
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
| | Namba (near Nambawia) | -91.2, 11.25 | bz_2_5 [2,10] | — | add; own door in the slot, not in the town (bible `dungeons_dead.md`, Namba; Tier II-IV). Nambawia site added at 3.1 (ruled 2026-11-29) |

### Marks
- Eldest's lair, Eirenoumbe (-64.75, 0.75, bz_4_10): seen, not entered.
- Ruins named: Esheumu (-74.75, 8.75), Izhu (-72.75, 8.75), Omoumu, old Umu.
- Names: Eyenome, Eyenuma, Exeomo caldera, Southern Range summit.

## 3. Settlement tiers
Ruled 2026-11-29 (the user): every settlement is an open cluster of kit buildings on the overworld, walked there
(seamless). No separate town maps; no picture, gate or stamp object stands for a place. Shops, inns, temples, trainers,
factions and citizens sit on overworld squares. "Menu town" below = a town with those services, not a menu screen.
A gate object is only a gateway in a wall. Walls per city, at least per state (`ART.md` 17).

Rules (PROVISIONAL, 2026-11-29):
- Walked: the 11 cities. Order: Isdi, Zhomelonga, Iitanii, then by dungeon. Stamp by peak pop: ≥ 60k 5 × 5; 25-60k
  4 × 4; < 25k 3 × 3.
- Menu town: ≥ 2 road links (§4), a dungeon door, or ≥ 25k. Cluster; inn, shop, temple, trainer, factions.
  3 × 3 if ≥ 25k, else 2 × 2.
- Village: ≥ 7k; may sit on a road. Props, green, inn. 2 × 2.
- Hamlet: < 7k. Props, well. 1 × 1.
- Stamp = overworld squares the cluster covers (64 grid; may grow when drawn at street scale, 3.4). Kit = `ART.md` 11 (lizard, human, froglok, sarnak). Style = regional variant.

| Place | Tier | Stamp | Kit | Style | Peak pop |
|---|---|---|---|---|---|
| Isdi | walked 1 | 4 | human | Barjiy highland port | 27.6k |
| Zhomelonga | walked 2 | 5 | lizard | Hegemony capital | 118k |
| Iitanii | walked 3 | 4 | human | Plain, oldest human | 40.5k |
| Sharjavar | walked | 2 | human | High Road frontier (inside dungeon 1) | ≈ 2k |
| Sozhozengo | walked | 5 | lizard | Hegemony market | 89.9k |
| Numbagagu | walked | 5 | lizard | Hegemony dragon cult | 74.3k |
| Edhavab | walked | 3 | human | Free Cities council | 24.9k |
| Insoma | walked | 3 | froglok | Siege Belt reed | 16k |
| Muulautlu | walked | 3 | sarnak | Free Cities, old lizard state | 16.7k |
| Ixiumu | walked | 3 | froglok | Highlands lakeshore (founded 9985) | new |
| Moelra | walked | 3 | human | Emagrip colony | 17.8k |
| Karvar | menu | 2 | human | Barjiy | 10.3k |
| Umu | menu | 2 | froglok | Iriumung, High Road | 8.9k |
| Ighumu | menu | 3 | lizard | Hegemony | 64.6k |
| Nambawia | menu | 3 | lizard | Hegemony | 58.7k |
| Yumbazhane | menu | 3 | lizard | Hegemony, old (3295) | 52.9k |
| Muawea | menu | 3 | lizard | Hegemony hill-port | 39.7k |
| Chirtavi | menu | 3 | human | Plain | 28.4k |
| Eimouch | menu | 3 | human | Adom colony | 25.9k |
| Jisrau | menu | 3 | human | Plain | 25.7k |
| Kherba | menu | 3 | lizard | Plain, mixed (10 sacks) | 25.3k |
| Shezheua | menu | 2 | lizard | Hegemony, first lizard city | 24k |
| Migbo | menu | 2 | human | Emagshir colony | 17.5k |
| Nombangom | menu | 2 | human | Southern Range; catacombs door | 16.2k |
| Oumorigo | menu | 2 | froglok | Siege Belt port | 15.5k |
| Muzhelula | menu | 2 | lizard | Marches, Emagad-held | 13.6k |
| Kajam | menu | 2 | human | Emagrip colony | 12.6k |
| Sutan | menu | 2 | human | Free Cities (13 sacks) | 11.7k |
| Molagago | village | 2 | lizard | Southern Range | 23.1k |
| Esana | village | 2 | human | Free Cities | 19.2k |
| Teten | village | 2 | human | Southern Range | 18.8k |
| Mozhimonyo | village | 2 | lizard | Hegemony salt town | 17.3k |
| Udhavab | village | 2 | human | Free Cities | 15.9k |
| Biyiniy | village | 2 | human | Plain | 14.7k |
| Numbazimu | village | 2 | lizard | Southern Range | 13.3k |
| Tsitnii | village | 2 | human | Barjiy, range foot | 7.7k |
| Beshwes | village | 2 | human | Barjiy | 7.1k |
| Dummar | hamlet | 1 | human | Barjiy | 4.9k |
| Benijim | hamlet | 1 | human | Barjiy | 2.3k (Beitjiir) |

Counts: walked 11, menu 17, village 9, hamlet 2. Isdi ring: Karvar, Umu, Tsitnii, Beshwes, Dummar, Benijim.
Zhomelonga ring: Shezheua, Ighumu, Mozhimonyo. Iitanii ring: Chirtavi, Jisrau, Kherba, Biyiniy.

## 4. Roads
`road:` per site for `w1-layout.yaml` (3.1). Each link once, on the first site. Ids = D9 names, lower case. Pass
routes carry their own road (`highpass` keys). Old links (`stonebridge`, `labyrinth`, `muawea` to `exeomo`,
`spectres`) retire in 3.1.

| Road | Site | `road:` |
|---|---|---|
| High Road | `isdi` | `beshwes, karvar, dummar, tsitnii` |
| | `beshwes` | `benijim` |
| | `benijim` | `umu` |
| | `umu` | `high_road` (pass route: Third Stone, Sharjavar, orc valley) |
| | `high_road` | `ixiumu` (north mouth to Eyenuma shore) |
| | `karvar` | `dummar` |
| Hegemony | `zhomelonga` | `sozhozengo, shezheua, numbagagu` (+ barge to `numbagagu`) |
| | `sozhozengo` | `mozhimonyo, nambawia` |
| | `shezheua` | `mozhimonyo` |
| | `mozhimonyo` | `yumbazhane` |
| | `nambawia` | `muawea` |
| | `numbagagu` | `ighumu, ritromgago` |
| | `ighumu` | `muzhelula` |
| | `muzhelula` | `shegambea` |
| Plain | `iitanii` | `insoma, chirtavi, kherba, biyiniy` |
| | `insoma` | `oumorigo` |
| | `oumorigo` | `omomi` |
| | `chirtavi` | `jisrau` |
| | `jisrau` | `sutan` |
| | `sutan` | `esana` |
| | `esana` | `udhavab` |
| | `udhavab` | `edhavab` |
| Coast | `edhavab` | `muulautlu` |
| | `muulautlu` | `migbo` |
| | `migbo` | `kajam` |
| | `kajam` | `moelra` |
| | `moelra` | `eimouch` |

- Trails only (no `road:`): Goblin Wastes, Southern Range (Nombangom, Teten, Molagago, Numbazimu), dungeons not
  listed. A trail = a `gorge`/way cut, 3.2.
- Ends: Third Stone and Sharjavar inside the pass; Ritromgago, Shegambea, Omomi are road ends at their doors.
- Barge (ruled 2026-11-30): a ferry landing (`stairs`) at each end by the nearest water; layout `ferries:`.
- Checks against §3: every menu town has ≥ 2 links, a door, or ≥ 25k. Villages on a through road: Beshwes, Benijim,
  Mozhimonyo, Esana, Udhavab. Spurs: Dummar, Tsitnii, Biyiniy, Yumbazhane.

## 5. Terrain classes
Worldgen regions stay biome-based (G grass/temperate, J jungle, H highland, D desert). Game regions are bands over
them: a `bands:` list (box + noise edge, 3.2) that sets new classes, scatter and herds.

### Region map
| Game region | Base | Classes used | New | Scatter/herd note |
|---|---|---|---|---|
| Hegemony | J | ground, woods, forest, swamp, river, sand, hill | cenote | limestone outcrops; guar herds out |
| Shegambea Marches | J, hill | as Hegemony | — | ruin props (Izhu, Esheumu) |
| Siege Belt | J coast | swamp, pool, sand, woods | — | swamp share up (`below` 0.3) |
| Dragon-Fortress Plain | G | ground, dry, woods, river | salt | horse/eolambia herds |
| Free Cities | G → D | dry, sand, ground | dune, salt | thornbush; palms at the Naarar |
| Goblin Wastes | G dry, J scrub | dry, woods, forest | sinkhole | goblin camp props |
| Southern Range | H | hill, mountain, ledge, summit, scree | snow, ice | above Frost Line: no trees |
| Barjiy, High Road | H | hill, woods, gorge, crag | thorn | cool: pine, birch |
| Dragon Highlands | H | lake, hill, mountain, rim (caldera) | — | froglok ruin props on shores |
| South Coast | D, G | sand, dry | dune | colony fields near ports |

### New classes
| Class | Walk | Fight | Where (rule) | Art |
|---|---|---|---|---|
| cenote | no (water in a pit) | deepWater | J band, ground, density 0.0005, 3-6 squares across; Numbagagu's great one a stamp | rim set + water |
| sinkhole | no | — (a shove in: trap `terrain: pit`, 3.2) | Goblin Wastes band, 0.001, 2-5 across | rim set (shares cenote rim) |
| salt | yes | — | stamps: Salted fields, Mii'isib, Uktiw; Free Cities flats by the Naarar mouth (unsure: bible names the river, not flats) | white crust ground, no scatter |
| dune | yes | rough | D or sand within 6 squares of the coast, Free Cities and South Coast bands | sand ridges, 2-3 variants |
| thorn | yes | rough | Barjiy band, hill and dry | thornscrub ground + `thornbush` |
| snow | yes | rough | elev ≥ Frost Line (H summit, ledge tops), Southern Range band | snow ground + snow cliff set |
| ice | yes | slip (new, PROVISIONAL) | lake inside the Frost Line | ice over `~` |
| glass | yes | — | Ibrati tomb stamp only (legend letter) | green glass ground |

- Frost Line: elev value set in 3.2 to cover the summit and the old gorge (D7).
- `slip`: no new fight terrain unless melee adds it; else ice = shallows. Ask melee track.
- Art per class goes to `ART.md` 2.1.

## 6. Levels
Rules (PROVISIONAL, 2026-11-29):
- Tier to level: I 1-3, II 4-5, III 6-7, IV 8-10.
- Open land: `level = 1 + 0.6 d`, max 10; `d` = places to the nearest start (Isdi, Zhomelonga, Iitanii). Worldgen
  `home:` becomes `homes: [isdi, zhomelonga, iitanii]` (3.2).
- Door pocket: squares within 12 of a door take its area 1's low level; blend to open land by 24. Not the whole slot.
- Inside: each area its own tier (phase 4 plans).

| Dungeon | Door slot | Tiers | Area 1 level | Nearest start (d) | Open level | Gap |
|---|---|---|---|---|---|---|
| 1 High Road pass | bz_8_9 | I-II | 2 | Isdi (1) | 2 | — |
| Karvar cellars | bz_8_8 | I | 1 | Isdi (0) | 1 | — |
| 3 Ice fortress | bz_8_7 | III-IV | 6 | Isdi (1) | 2 | +4: summit climb, cold the warning |
| 2 Exeomo mine | bz_5_8 | II-IV | 4 | Isdi (3) | 3 | +1 |
| 4 Lost temple | bz_6_5 | I-III | 2 | Isdi (3) | 3 | −1 |
| Nombangom catacombs | bz_7_5 | I-III | 2 | Isdi (3) | 3 | −1 |
| Chejeumu | bz_5_10 | I-II | 2 | Isdi (3) | 3 | −1 |
| 6 Drowned Ingouma | bz_5_10 | I-II upper, III-IV lower | 2 | Isdi (3) | 3 | −1 |
| 5 Labyrinth | bz_4_9 | II-IV | 4 | Zhomelonga (3; further walked) | 4 | — |
| 8 Shegambea | bz_2_8 | III-IV | 6 | Zhomelonga (1) | 2 | +4: a known horror |
| 10 Ritromgago | bz_2_7 | II-IV | 4 | Zhomelonga (1) | 2 | +2 |
| Salt caves | bz_2_7 | I-III | 2 | Zhomelonga (1) | 2 | — |
| 9 Inggomi | bz_5_2 | II | 4 | Iitanii (0) | 1 | +3: plague quarantine |
| 11 Ihizingo | bz_4_2 | I-II | 2 | Iitanii (1) | 2 | — |
| Omomi | bz_5_1 | I-III | 2 | Iitanii (1) | 2 | — |
| Salted fields, Ibrati | bz_4_4 | I-III | 2 | Iitanii (2) | 2 | — |
| 7 Ngoumigami | bz_7_1 | III | 6 | Iitanii (2; further walked) | 3 | +3 |

- Tier I rings (D2): Isdi has High Road, cellars; Zhomelonga has salt caves; Iitanii has Ihizingo, Omomi, salted
  fields. All three met.
- Gaps of +3 or more (ice fortress, Shegambea, Inggomi, Ngoumigami) sit near a start. Kept: hard counters fine;
  each needs a tell at the door (phase 4 plans). Inggomi stays in Iitanii's slot with a warning at the door: a
  Lantern Order quarantine line (ruled 2026-11-29).
- `d` measured on the slot grid (Chebyshev) here; worldgen counts walked places, and worldgen wins (R46, Claude
  2026-12-19): bz_4_9 and bz_7_1 rows take its levels.

## 7. Entrances
Square = §2 [x,y] × 1.6 on the 64 grid, before 1.6a nudges. Road = the §4 link that reaches the door (trail if none).
Opens on = first map; "new" = built in phase 5.

| Site | Square (64) | Road | Opens on | Second way in |
|---|---|---|---|---|
| High Road pass (south gate) | bz_8_9 [26,13] | `umu` | pass canyon (`highpass` keys) | north mouth bz_7_9 [32,26] from `ixiumu` |
| Orc valley / slaver caves | bz_7_9 [24,27] | pass route | `orc_castle`, `orc_mines` | — |
| Karvar cellars | bz_8_8 [54,48] | in Karvar | `mill_cellars` | -> Deep Den (bible) |
| Exeomo mine | bz_5_8 [16,42] | trail | `ember_hall` | `ember_duct` (side duct: open ruling) |
| Ice fortress | overlay: track from `tsitnii` to the Giants' Stair | `tsitnii` | built | — |
| Lost temple | bz_6_5 (court on the surface, 2026-12-05) | trail | `temple_maze`, `temple_court2` | `temple_sewer`, `temple_deep` |
| Labyrinth | bz_4_9 [51,45] | trail | `labyrinth` (tools/labyrinth.js) | — |
| Drowned Ingouma | bz_5_10 [16,26] | trail from `ixiumu` | new (upper) | deep -> Tithe Road (bible) |
| Chejeumu | bz_5_10 [16,61] | trail | `sarnak_fort` (recast, D4) | — |
| Ngoumigami | bz_7_1 [54,3] | trail from `muulautlu` | new | — |
| Shegambea | overlay bz_2_8: Clearance gate (road from `muzhelula`), River Gate (west) | `muzhelula` | built | — |
| Inggomi | bz_5_2 [10,29] | trail from `insoma` | new | — |
| Ritromgago | overlay bz_2_7/bz_2_6 (centre -81.8, 8.7) | `numbagagu` | built 2026-12-07 (hill, Drain, dig, tomb) | salt caves -> dig -> tomb |
| Salt caves | bz_2_7 [2,30] | trail from `shezheua` | new | -> Ritromgago |
| Ihizingo | bz_4_2 [3,61] | trail | new | — |
| Omomi | bz_5_1 [48,10] | `oumorigo` | new | — |
| Salted fields | bz_4_4 [6,48] | trail from `biyiniy` | open ground (salt stamp) | — |
| Ibrati tomb | bz_4_4 [54,61] | trail | new (glass stamp) | — |
| Nombangom catacombs | bz_7_5 [54,35] | in Nombangom | new | — |
| Nsouga camp-town | moving | — | — | ruling: moving-site rule (3.2) |

- Stamped doors may sit on or across a place edge since 3.1 (stamps cross edges); only canyon marks still may not.

## 8. Followers
Ruled 2026-11-29 (the user): draft, not balanced; rings need no fixed count. Beren, Cyrus, Lorc: picked at New Game,
any start, not placed in the world. The rest wait at home. Homes go to `start.yaml` `place`/`at` in 3.6.

| Hero | Home | Condition |
|---|---|---|
| Beren, Cyrus, Lorc | — (New Game pool) | picked at start |
| Kalavar | orc camp, High Road | bought out, pit duel, or freed |
| Dragonborn lord (art ca505156; name to come) | to come | — |
| Thysgnon | to come | — |
| Jadier | Numbagagu | free |
| Jabiku | Ritromgago | after Ritromgago (ally, D8) |
| Spawnee | Iitanii | free |
| Crusader | Iitanii, Ibrati Lodge | Lodge standing |
| Tevax | trial only | — |

Not playable (ruled 2026-11-29): Arvir (NPC, unplaced; `arvir_npc` stays in the slave pen until redrawn); the Thief
(recurring pseudo-villain, written later).

## 9. Keep slots
Spec for 3.2 (`tools/worldgen.js`):
- Layout `keep: [bz_r_c, ...]`: worldgen copies that place from the current `data/outdoors.yaml` (rows, legend,
  encounters) unchanged; neighbours' edges are generated to meet it (its edge squares fixed, as `FIX`).
- Layout `overlays:` list of `{place, at: [x,y], rows, legend}`: laid after generation, before diagonals and joins.
  Hand edits go here, never into `outdoors.yaml`.
- A kept slot whose grid changed (1.6a 40 -> 64) is dropped with a warning; keep starts after 1.6a.
- Validate: a kept place's exits still meet a walkable neighbour square; else fail.
- Candidates once crafted: the three start slots (bz_8_8, bz_1_7, bz_5_2). None kept now.
