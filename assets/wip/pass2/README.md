# Tile pass 2 (2026-11-30)

Ruled: spend to ≥ 7000 used this cycle, then check in (the user, 2026-11-30). `docs/world/ART.md` 18.

- `ids.txt`: every job, `name id gens`. `sh fetch.sh [name...]` pulls them; `sh frames.sh` a 16-object pack's frames.
- `sheets/`: tilesets (pro, 64 px; tall sets 25 tiles). `kits/`: building kits (square_topdown, 64, materials).
  `objects/<pack>/frame_i.png`: 16-object prop packs (64 px). `objects/dragon_skeleton.png`: 256 px.
- All fetched and viewed.

| Kind | Items | Gens |
|---|---|---|
| Tilesets | saltcave, cellar, catacomb, cenotegreen, frogruin, icecave, rampart, oasis, lavadeck, obsidian, saltpan, buried, deepswamp, cenotetop, frogwall, stockade, waterwall, lavawall, brine, icewall, crevasse, frostforest, marble, fevergarden, milkpool, hornwall | 650 |
| Joins (ART.md 11) | hill-savanna, path-savanna, crag-hill, crag-floor, marsh-sand, floor-water, sand-savanna | 175 |
| Kits | iitanii/house2, emagrip/house2, sozhozengo/arcade, froglok/civic, froglok/basalt2, sarnak/civic, freecities/earth; dungeon forge, library, saltfarm, ribbarrow | 110 |
| Prop packs | highroad, cellar, temple, exeomo, drowned, frogsiege, labyrinth, icefort, saltspear, deadcity, lagoon, westcity, lakecity | 130 |
| Set-piece | dragon_skeleton (256) | 10 |
| Set-piece subtotal, batches 1-3 | | 1075 (balance 5642) |
| Batch 4: town paving, overworld, dungeon | pave_saurian, pave_granite, pave_brick, pave_limestone, pave_sandstone, pave_basalt, deck_stilts, quay, dunes_high, ploughed, wheat, reedbed, mangrove, scorched, snowmeadow, lakeice, ossuary, cistern, saltglaze, junglepave | 500 |
| Batch 5: kits | human/saltglaze, human/cottage, froglok/dome, dungeon ice, limestone, orcfort | 60 |
| Batch 5: prop packs | chejeumu, barrow, catacomb, cove, library, salt, cenote, canalcity, colony (bronze statue), sarnak, dungeon, orc | 120 |
| Batch 6: walls, floors, overworld, joins | cryptwall, frogruinwall, saltwall, minerails, librarytile, forgegrate, drownedsteps, badlands, oakforest, junglecanopy, shorerocks, heather, thornscrub, lavacrust; joins granite-snow, marsh-meadow, water-marsh, road-snow, road-savanna, jungle-limestone | 500 |
| Batch 7: cliffs, walls, interiors, farmland, forests | mesacliff, chalkcliff, sandruinwall, sewer, palacecarpet, shipdeck, graveyard, orchard, vineyard, ricepaddy, tundra, gravelpath, mushrooms, caveriver, peatbog, pineforest, snowpines; joins savanna-hill, granite-meadow, sand-limestone | 500 |
| Batch 8: joins, wall feet, wanted, ground | joins savanna-rise, rise-granite, cavefloor-rock, sand-marsh, lake-cavefloor, sand-savanna, savanna-jungle, savanna-meadow, ash-granite, sand-rocksalt, road-limestone, marsh-jungle; tall feet lava, swamp, lake v cave rock; lavadeck2, oasis2, swampdeep, scree_granite, crackedmud, fordstones, plankbridge, reefshallows, wildflowers, bamboo, elephantgrass, cavemoss, obsidian2; re-rolls wildflowers2, plankbridge2 | 750 |
| | | **3505** (balance 2991) |

## Use (3.10b, 2026-11-30)
| Use | Sets |
|---|---|
| Overworld ground (3.10c) | badlands, crackedmud, dunes_high, elephantgrass, heather, lakeice, mangrove, peatbog, reedbed, reefshallows, scorched, scree_granite, shorerocks, snowmeadow, tundra, wildflowers2, lavacrust, obsidian2, fordstones, swampdeep, oasis2, cenotetop |
| Overworld canopy and cliffs (3.10c) | oakforest, pineforest, snowpines, frostforest, junglecanopy, bamboo (weak), mesacliff, chalkcliff, crevasse, thornscrub |
| Overworld farmland, by towns (3.10c/d) | ploughed, wheat, orchard, vineyard, ricepaddy |
| Overworld joins (3.10c, as worldgen needs) | every `join_*` but cavefloor_rock, lake_cavefloor |
| Towns (3.10d) | pave_saurian, pave_granite, pave_brick, pave_limestone, pave_sandstone, pave_basalt, quay, deck_stilts, plankbridge2, gravelpath, graveyard, stockade, junglepave, saltglaze |
| Surface ruins (phase 5 sites) | buried, drownedsteps, frogruin, frogruinwall, frogwall, sandruinwall, marble, rampart |
| Dungeons (phase 5) | brine, catacomb, cavemoss, caveriver, cellar, cenotegreen, cistern, cryptwall, foot_lava_rock, foot_swamp_rock, foot_lake_rock, forgegrate, hornwall, icecave, icewall, join_cavefloor_rock, join_lake_cavefloor, lavadeck, lavadeck2, lavawall, librarytile, milkpool, minerails, mushrooms, ossuary, palacecarpet, saltcave, saltpan, saltwall, sewer, waterwall, fevergarden, shipdeck, deepswamp |
| Superseded | wildflowers (wildflowers2), plankbridge (plankbridge2), oasis (oasis2), obsidian (obsidian2) |

Convert an overworld or town set: `~/.venvs/worldsim/bin/python tools/w1sheet.py assets/wip/pass2/sheets/NAME.png art/worldtiles/w1/NAME.png`.

## Wired
- City kits: `assets/world/cities.yaml` (`iitanii_house` → house2; `sozhozengo_arcade`, `froglok_*`, `sarnak_*`,
  `freecities_earth`). Used by the Sozhozengo, Edhavab, Insoma, Muulautlu, Ixiumu, Moelra plans.
- Overworld (3.10c, `tools/w1sheet.py` -> `art/worldtiles/w1/`): heather heath, wildflowers2 flowers, elephantgrass
  tallgrass, crackedmud mud, dunes_high erg, mangrove, scorched ash, lavacrust crust, obsidian2 obsidian, tundra,
  shorerocks rocks, swampdeep deep, oakforest oakwood, pineforest pinewood, snowpines snowwood, badlands, peatbog peat, mesacliff mesa, chalkcliff chalk, reedbed (cut `--peel 6`), cenotetop limestone (3.10e).
- Towns (3.10d): pave_saurian, pave_granite, pave_brick, pave_limestone, pave_sandstone, pave_basalt -> `pave-*`.
- Not wired: tilesets, joins, dungeon kits, prop packs, batch 4-6 (`colony` frame 0 is a bronze swordsman: Moelra's Clearer) (phase 5 builds; joins when `tools/joins.js` reports a need).

## Notes
- Batch 8 weak: `wildflowers` (no flowers; `wildflowers2` good), `plankbridge` (reads as brick; `plankbridge2` good), `bamboo` (reads as shrubs).
- `emagrip/house2` still blue-grey, not white: recolour (free) before use; Moelra uses `emagrip/house`.
- `hornwall` lower base is not `milkpool`'s: grounds differ slightly.
