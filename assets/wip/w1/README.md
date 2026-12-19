# W1 open world: the first tiles (2026-11-24)

Seventeen PixelLab pro top-down sets (64 px, high top-down, 25 generations each) for the gaps in `archive/docs/TILES_TO_GET.md`'s
W1 section, in its order. Generated, fetched and wired into the `w1` tileset (see the end).

    sh fetch.sh [name...]    # sets in ids.txt -> sheets/<name>.png and .meta.json

Every set is chained to existing art through its base tiles, so the shared grounds match exactly: the lake-country
grass is the west's (base 6cb738b4, checked pixel-identical in every sheet that has it), the water is the lake
country's (63daef8f), the jungle floor (9571a5ef) and swamp water (9a937a3e) are the jungle set's, and the canopies are
the jungle's (caa70d97) and the vale's forest (6e7a824e). Two new bases came out of this round and are reused: beach
sand 2ae2c281 and jungle mountain rock 5c9bf4aa.

| Set | Id | Lower -> upper | Kind | Fixes (TILES_TO_GET W1 item) |
|---|---|---|---|---|
| beach | 3e88e48b | lake water -> pale golden sand, a wet strip with surf | flat | 1, coast |
| sea | 345676bd | deep navy sea -> lake water | flat | 1, the sea told from the lakes |
| jbeach | b245e3f6 | swamp water -> beach sand, a mud strip | flat | 1, the jungle's coast |
| dune | 7837223a | beach sand -> grass | flat | 1, sand inland of a beach |
| jdune | 420a5e06 | beach sand -> jungle floor | flat | 1, the same in the jungle |
| jcanopy | e129d368 | grass -> jungle canopy, a wall of trunks | cliff | 2, jungle in grassland places |
| floorgrass | ea7a50aa | jungle floor -> grass | flat | 2, grass in jungle places |
| jforest | c480e965 | jungle floor -> temperate canopy, oak trunks | cliff | 2, forest in jungle places |
| jhill | 4f627f52 | jungle floor -> a lighter rise, an earthen bank | cliff | 3, jungle hills |
| jslope | 76da5771 | jungle floor -> mossy mountain rock, a cliff | cliff | 3, jungle mountains |
| jring | ddf52533 | mountain rock -> a higher, paler shelf | cliff | 3, the mountain's next ring |
| ford | 4e18a9bf | lake water -> a shallow ford over sand and stones | flat | 4, rivers |
| reeds | a489e0fb | lake water -> grass, a reedy bank | flat | 4, river banks |
| savanna | ba5400d0 | grass -> dry gold grass | flat; toned to olive-gold in the repo (2026-11-24: saturation ×0.8, hue +0.03, value ×0.86, so it reads as dry grass, not a yellow mat; a re-pull undoes it) | 5 |
| marsh | 703c117b | bog moss and pools -> grass | flat | 6 |
| redrock | 754b4f69 | grass -> red clay mesa, a banded slope | cliff | 8, the labyrinth's rock |
| basalt | 16725d75 | grass -> black basalt, a cinder slope | cliff | 8, Exeomo's rim |

The prompts are in each sheet's `.meta.json`. Their shared style line: "clean flat colour areas, no speckle noise, bold
stylised 16-bit JRPG pixel art" for the lake-country side, "chunky 16-bit RPG pixel art ... flat cel shading with three
tones, simple bold shapes" for the jungle side (the jungle set's own wording).

## Faults to fix by hand before use (free pixel edits)

- `jdune`: a thin yellow rim where the sand meets the jungle floor.
- `sea`: the deep water came out indigo rather than navy; shifted toward the lake water's in `art/worldtiles/w1/sea.png` (3.2).

## Wiring (done, 2026-11-24)

All of the open world's places draw from one tileset, `w1` (`data/tilesets.yaml`), with copies of these sheets (and their
`-cut` sheets, `python3 tools/cutsheet.py`) in `art/worldtiles/w1/`. A terrain may have `also` sheets, one a lower
ground, chosen per corner (`src/ui/game/tilemap.js`), so the beach sits over sea, lake or swamp water and grass over
water, a river, sand, the jungle floor, bog or moss. The generator (`tools/worldgen.js`) gives each square its region's
letters, so grassland and jungle run into each other inside a place and across its edges. `redrock` is not used: the
labyrinth and the desert's outcrops are `redcliff` (a 2x2-block cliff over sand), made in the same pass.

## The art pass of 2026-11-24 (budget 1000 generations; spent 161 by the balance)

| What | Id | Generations |
|---|---|---|
| `redcliff`: beach sand -> red sandstone cliff (tall, 25 tiles) | 8936ed17 | 25 |
| `moss`: jungle floor -> shady mossy grass, the band between the jungle and the grassland | 58e04ddd | 25 |
| `grassmoss`: mossy grass -> the lake-country grass | 609b31f9 | 25 |
| Map objects (`objects/`, cut into `art/worldtiles/w1/props.png`): oak, pine, thicket, meadow clump, broad tree, thorn tree (and a first try), ferns, bones, grass tuft, flowering shrub, wildflowers (and a first try) | see `ids.txt` | 11 |
| `gslope`: grass -> rough weathered granite, a craggy bank (the grassland's mountain, `#`; it replaces the vale's flagstone `orc-slope`, which read as paving across the south) | 8e2537c8 | 25 |
| `gledge`: granite -> a higher crag of pale boulders (`(`; replaces `ring1`) | 7659b4cb | 25 |
| `gsummit`: crag -> a summit of pale rock and old snow (`?`; replaces `ring2`) | 9788cee6 | 25 |

Free pixel edits in the same pass: `savanna` toned from saturated gold to olive-gold (see its row above).

The moss band: brown floor -> moss -> bright grass, two squares of moss on the jungle's side and one on the grass's.

## The art pass of 2026-11-25 (spent 177 by the balance: 7905 -> 7728)

| What | Id | Generations |
|---|---|---|
| `streamgrass`: stream -> grass, a narrow bank (the shallows' banks in the grassland) | 79f111d2 | 25 |
| `streamfloor`: stream -> jungle floor | 11b6478e | 25 |
| `streamlake`: lake -> stream (a stream running into a lake) | 8347666e | 25 |
| `streamswamp`: swamp water -> stream | b54cf28a | 25 |
| `swamplake`: swamp water -> lake (no hard join between the two waters) | bd57c2c1 | 25 |
| `gcliff`: grass -> granite, tall (25 tiles; the open mountains' first rise, `#`) | e488bc0f | 25 |
| `jcliff`: jungle floor -> mossy rock, tall (`▵`) | e57552b2 | 25 |
| Bridge map objects (`objects/bridge_v.png` used, cut into `art/worldtiles/w1/bridge.png`; `bridge_h.png` unused, its wood is another colour) | a3900e28, 72df8a12 | 2 |

Free edits in the same pass: `python tools/grade.py art/worldtiles/w1` (greens desaturated and pulled to olive, every
sheet alike; `graded.json` keeps what is done) and `--calm` on the road and jungle-trail sheets (speckle softened).
Rerun both after `tools/plaingrounds.py` remakes a sheet.

## World phase 2, ground sets A (2026-11-29; budget 745; spent 136 by the balance: 7663 -> 7527)

| What | Id | Generations |
|---|---|---|
| `thorn`: savanna -> thornscrub (flat; chained to savanna's upper 5aea9447). Toned like `savanna` in the repo (whole sheet: saturation ×0.8, hue +0.03, value ×0.86; checked: its savanna then matches the repo's to the pixel) | 4c85b8f9 | 25 |
| `snow`: grass -> snowfield (flat; chained to the grass 6cb738b4; snow base a4a52e63) | 1d6c6b54 | 25 |
| `snowcliff`: snow -> glacier ice, a low ice wall (0.25; terrain `glacier`) | 7ca4933a | 25 |
| `objects/frost_tree.png`: frost-killed pine, 96 × 128 (in `props.png` at 693,0) | e0f92bae | 10? (the balance fell 136 for the four) |

Wired: `w1` terrains `thorn`, `snow`, `glacier`; ground letters `⁂ ❄ ◇` (`data/rules.yaml`); sprite `frost_tree`. Not laid
yet: worldgen emits them from 3.2 (bands). Not run through `tools/plaingrounds.py` yet (do it once laid and seen).
Not seen in the game.

## World phase 2, ground sets B and C (2026-11-29; balance 7527 -> 7402)

Balance fell 125 for 100 of these: character jobs not from this session ran on the account at the same time
(890bfe67, 2ca8dcd9). The A pass's 136 likely includes some too.

| What | Id | Generations |
|---|---|---|
| `glass`: grass -> fused green glass (flat) | 2f70ca6a | 25 |
| `ice`: lake water -> frozen lake (flat) | f94ca886 | 25 |
| `dunes`: beach sand -> dune ridges (flat) | cfd21ca5 | 25 |
| `cenote`: lake water -> jungle floor, limestone wall (0.25). **Weak**: no white wall, reads as a jungle bank. Not wired; retry with an unchained upper or a taller transition | 017775c9 | 25 |

Wired: `w1` terrains `glass`, `ice`, `dunes`; letters `⊙ ⌗ ∾`. Salt: made 3.2, below.

## 3.2 recolours (2026-11-30; free, 0 credits)

| What | From | Change |
|---|---|---|
| `sea` toned: deep water (hue > 0.58) hue -0.115, sat x1.25, value x0.82; lake side and rim untouched. Wired with corners read the other way up (as `swamplake`), `over: water`. `-cut` made with inverted `--corners`, so the lake-water pixels are cut and the animated water shows | `sheets/sea` | `art/worldtiles/w1/sea.png`, `sea-cut.png` |
| `salt`: `dunes`' upper to salt crust (hue 0.115, sat 0.075, value 0.925 + 0.3 x (v - 0.85): ridges flattened); sand (lower palette) exact. Wired `over: sand` | `sheets/dunes` | `art/worldtiles/w1/salt.png`, `salt-cut.png` |

## World phase 2, settlements (2.4; 2026-11-29; balance 7387 -> 7217, 170, all ours)

| What | Id | Generations |
|---|---|---|
| `citywall` try 1: grass -> granite wall (tall). **Failed**: top drawn as grass inside a parapet. Kept as `sheets/citywall_try1` | 0a91c2a4 | 25 |
| `citywall`: grass -> Barjiy grey granite city wall, paved walk, crenellated rim, arrow slits (tall; upper `eadca964`). No timber band | 1b4fdc70 | 25 |
| Human props, 16 at 64 px (`objects/human/`) | 0b419c09 review | 10 |
| Human buildings, 4 at 128 px: green, inn, market hall, toll house | 5b78eff5 review | 10 |
| Human gate, 256 px | 8d8c5e37 | 10 |
| Froglok props, 16 at 64 px (`objects/froglok/`) | 6c241ed1 review | 10 |
| Lizard props, 16 at 64 px (`objects/lizard/`) | b666514b review | 10 |
| Froglok gate, 256 px (reed arch on stilts, copper domes) | 50fb5c57 | 10 |
| Lizard gate, 256 px (serpent frieze, jade tile, thatched towers) | e7f0ebcd | 10 |
| Kits (5 × 10): `assets/wip/cities/README.md` | | 50 |

Per-object ids: `objects/<culture>/ids.txt`. Download: `https://api.pixellab.ai/mcp/objects/<id>/download` (gates:
`map-objects`).

Wired:
- `w1` `fort` (`@`, city walls) -> `plain/citywall.png` (+ cut). Orc-fort wall and its banner/window faces dropped.
  Seen in game at Zhomelonga (bz_1_7): clean. One wall for every city for now.
- Props `hu_*`, `fr_*`, `lz_*` in `w1`, strips `art/worldtiles/w1/{human,froglok,lizard}.png` (cropped, 4 px apart,
  order of `ids.txt`). Not placed: worldgen lays them from 3.4.
- Pipeline for `citywall`: copy to `art/worldtiles/w1/`, `cutsheet.py --cliff`, plaingrounds, grade (only the four
  citywall files kept; see below).

**Fault found:** `tools/plaingrounds.py assets/wip/w1/plain.json` no longer reproduces the committed plain sheets
(drops `reeds`, `marsh` from `sheets.json`; ~50 sheets differ), and `grade.py` then grades the hand-toned `thorn`,
`snow`, `glass`, `ice`. Reverted; only citywall's outputs kept, their hashes added to `graded.json`. Don't run either
over the whole set until fixed.
Fixed 2026-12-19 (F9): not a bug in either tool. The committed plain sheets were graded and toned after plaining
(grade.py, then earthgrade, relift, reground) and 7 sources retired, so no run reproduces them, and 187 sheets no
longer match `graded.json`'s hashes. Both tools are now safe by default: `grade.py` lists and stops (`--go`, `--only`,
`--baseline`); `plaingrounds.py` writes a changed sheet as `<name>.new.png` (`--force` to overwrite) and keeps
`sheets.json`'s other entries.

## World phase 2, cities, doors, sarnak, cenote (2026-11-29; balance 7217 -> 6952, 265, all ours)

| What | Id | Generations |
|---|---|---|
| Nine walked cities seen from outside (`cities/README.md`, `cities/ids2.txt`) | see ids2 | 90 |
| Twelve dungeon doors, 4 candidates each (`doors/README.md`) | see `doors/ids.txt` | 120 |
| Sarnak props, 16 at 64 px (`objects/sarnak/`), gate 256 px | 1821ae47 review, 2c112890 | 20 |
| Sarnak kit (`assets/wip/cities/README.md`) | 1c61d1a8 | 10 |
| `cenote` retry: lake water -> white limestone, sheer layered wall (0.5, tall; upper unchained `ff75d7cc`). Good. Try 1 kept as `sheets/cenote_try1` | 8becaba7 | 25 |

Wired: `city_<name>` (9), `entry_<name>` (12, strip `doors.png`), `sa_*` (strip `sarnak.png`), terrain `cenote`
(`like: forest`, lift) with letter `⊚` Limestone rim. Cenote graded in a scratch folder (cut, grade), hashes added
to `graded.json`. Its limestone top does not join the jungle floor: needs a floor -> limestone set when laid.

## World step 1 (2026-11-30; balance 6952 -> 6892, 60, all ours)

| What | Id | Generations |
|---|---|---|
| Kits: Iitanii house, civic; Emagrip house, civic; Free Cities basalt (`cities/README.md`) | see there | 50 |
| `objects/jetty_barge_landing.png`: wooden barge landing, plank jetty, mooring posts, barge alongside, 256 px, high top-down | 25734394 | 10 |

Wired: `fr_barge` in `w1` (`art/worldtiles/w1/ferry.png`, the object cropped to 224 x 186), the ferry `sprite` in
`w1-layout.yaml`. `fr_jetty` stays in `froglok.png`, unused.

**City walls (ART.md 17): not bought.** `create_topdown_tileset` (pro, 64 px, transition 1.0, lower = grass base
6cb738b4, 25 each) is the tool `citywall` was made with (the meta has `transition_description`); the brief listed
only `create_tiles_pro`, whose tileset makes 16 tiles at elevation 12 at most, not the 25-tile tall layout `cutsheet.py
--cliff` reads. The auto-mode classifier denied the topdown call. Ruling needed: allow it or accept the 16-tile set.


## City walls (2026-11-30; balance 6892 -> 6717, 175)
`create_topdown_tileset` pro, 64, tall (transition 1.0), lower chained on citywall's grass `6cb738b4`, upper the
city's paving. Ids `ids.txt`. Sheets -> `tools/wallsheet.py` (grass swapped for citywall's plain grass, then cut; no
plaingrounds or grade). Terrains `wall_<city>` in w1, letters ◧◨◩◪◰◱◲ (rules.yaml), layout `wall:` per site.

| Wall | City | Look | Cost |
|---|---|---|---|
| `wall_zhomelonga` | Sozhozengo (Hegemony; Zhomelonga's own walls are kit) | pale limestone, inscription bands | 25 |
| `wall_iitanii` | Iitanii | red brick face, limestone merlons (no limestone upper course) | 25 |
| `wall_edhavab` | Edhavab | black basalt, lizard faces, plaster flecks | 25 |
| `wall_insoma` | Insoma | golden reed palisade, copper bands | 25 |
| `wall_muulautlu` | Muulautlu | ochre sandstone, glyph frieze | 25 |
| `wall_ixiumu` | Ixiumu | black basalt, signs, copper merlons | 25 |
| `wall_moelra` | Moelra | white bastioned, cut corners | 25 |

Seen in game (headless shots): Iitanii, Sozhozengo, Insoma, Ixiumu, Edhavab, Moelra clean. Muulautlu not shot.

## Granite mountains (2026-12-16; the user; 50, balance 744)

| Sheet | Id | Kept |
|---|---|---|
| `granite-rock` | 5aeecf04 | no (reads as flagstones) |
| `granite-rock2` | 8971a2a9 | yes: `ov/rock-grass.png` (terrain `bedrock`); its all-rock tile replaces `ov/granite-cliff.png`'s flat tan tops |

`ov/granite-cliff.png` (c175f566, the draft) now draws every mountain tier (wall, ledge, summit) and the canyon (crag,
cledge, csummit), over water too. Worldgen lays `#` in whole 2x2 blocks again.

## Zones (2026-12-16; the user; 175 of 216, `docs/world/ZONES.md`)

| Sheet | Id | Kept |
|---|---|---|
| `z-charred` | 9c66a642 | `ov/charred-grass.png` (lifted, rim recoloured) |
| `z-wakemoss` | ec48139d | `ov/wakemoss-grass.png` (teal band recoloured) |
| `z-dreaddirt` | f7c3b863 | no (crazy paving) |
| `z-dreaddirt2` | 41cdf9f6 | `ov/dreaddirt-grass.png` |
| `z-lavarock` | edfec883 | `ov/lavarock-grass.png` |
| `z-leafmold` | d66aa114 | `ov/leafmold-floor.png` (sat x0.62, orange rim recoloured) |
| `z-swampgrass` | de7fabb9 | `ov/swampgrass-marsh.png` |
