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
| | | **2255** (balance 4462) |

## Wired
- City kits: `assets/world/cities.yaml` (`iitanii_house` → house2; `sozhozengo_arcade`, `froglok_*`, `sarnak_*`,
  `freecities_earth`). Used by the Sozhozengo, Edhavab, Insoma, Muulautlu, Ixiumu, Moelra plans.
- Not wired: tilesets, joins, dungeon kits, prop packs, batch 4-6 (`colony` frame 0 is a bronze swordsman: Moelra's Clearer) (phase 5 builds; joins when `tools/joins.js` reports a need).

## Notes
- `emagrip/house2` still blue-grey, not white: recolour (free) before use; Moelra uses `emagrip/house`.
- `hornwall` lower base is not `milkpool`'s: grounds differ slightly.
