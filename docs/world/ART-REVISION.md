# Art revision (ground seams, villages, towns, walls)

The user, 2026-12-20: tiling "profoundly busted" (bz_8_9 shots: many grounds in close proximity); village buildings
too small; town buildings and walls are "giant flat rectangles with smaller flat rectangles substituting for detail".
Builds on `ART-IMPROVEMENT.md` (Standards, QA, Decisions still hold).

The user's rulings (2026-12-20):
- No temporary patches. Only solid fixes go in; each fix lands whole, with the art it needs.
- Plan now; implement from the 2026-12-24 refill.
- Village houses use the kit view (as towns). Door rule (the user, 2026-12-26, on the Isdi pilot; replaces "as tall as the tallest hero"): an opening about 50 px wide and
  76 high (a person is drawn about 50 x 80), grand arches to 85 at the crown, and a door with its frame at most half its house's
  front. 36 x 96 read as too thin, 60 x 88 as too big for the houses.
- Nothing stands in a doorway (the user, 2026-12-26). What a place is shows beside its door (`w1-layout.yaml` `doorSprites`), its foot
  on the ground about 20 px in front of the wall (`lift: -5`), never level with the wall's foot: that reads as floating.
- At least 8 px of wall between a door with its frame and any window beside or over it (the user). `housepic.py`: `lift`, `move`.
- Open ground, a square or more, round every building: never against a wall or another building (the user, 2026-12-26). `citygen.js`
  skips such a spot for a filler house and stops with an error on one placed by hand. Two alike never stand side by side.
- A building's shadow starts under its wall's foot, darkest there, as wide as the foot (the user: a gap reads as floating).
  Its picture ends at the wall's foot: no step, no painted shadow (`foot:` in `pictures` cuts one).
- No picture cut through a chimney, eave or lintel: crop only empty ground, `erase` what stands beside the building. Look at each
  made picture at 3x or more, whole, before it goes in.

**Session use:** first open item in "Order"; do it; set its State; Log line (date, item, spend, result).

## State (2026-12-26)
Any two dry grounds meet: each has a `clean` sheet, its own fill with a transparent outside, so no pair needs its own art
(replaces G1-G3, T2, T6). No ground edge in the open world lacks a sheet (`seams.js` 0 of 51,318). Every ground has a cliff of its own rock. All nine plan
towns have whole-picture buildings, figure-size doors, open ground round every house, and walls of one stone (the user's go-ahead
2026-12-26, from Isdi's pilot). So have all villages and hamlets, Karvar, the orcs' hovels and the lost temple's clutch-houses,
from the towns' own pictures. 1195 of 2500 spent (balance 8805, stop 7500). The user looks (ISSUES P28); then F22, F11, F12.

## Diagnosis (2026-12-20)
Measured by one-off scripts over `data/outdoors.yaml` and the w1 sheets; T1 makes them a tool.

| # | Fault | Measure | Cause |
|---|---|---|---|
| 1 | Third-ground seams | 46% of ground edges in the open world (30,689) have no sheet for their pair | Every w1 ground has one sheet, nearly all "over grass". A pair with no sheet draws the nearest sheet's lower ground (grass, savanna, ash) as a strip between them: the green halos round dry grass on frozen dirt |
| 2 | Plan pairs that can't meet | 5 of 12 plan types: KD savanna/soil, FB sand/badlands, RC badlands/sand, DL dreaddirt/savanna, LS lavarock/crust | `plan.types` chose fill and patch by look, not by sheets |
| 3 | Grass boxes | Isdi's outskirts, every village off grassland | Sites stamp the region's grass; the plan pass skips stamped squares (FIX). Square outline |
| 4 | Grass road seams | Road (`path`) has one sheet, over grass | Every road through a non-grass fill |
| 5 | Region leftovers | Jungle floor, moss, hill, jhill in ~half the busy views | Stamped, PLAIN, woods and hill squares keep region letters under the plan |
| 6 | Blocky patches | L-shapes, one-square necks (bz_8_9 shot 1) | Thresholded noise on whole squares; no smoothing after the `clear` cut and road cuts |
| 7 | Rock reads as paving | `crag` (canyon rock) grey slabs (P14) | Plateau tile is flagstone-like at scale |
| 8 | Grounds per view | 11x16 views: median 3, p90 6, max 12 (plan's aim: fill, patch, road) | 1-6 together |
| 9 | Small village houses | longhut 150x140, cottage 136x121, hu_inn 119x113: ~2 squares; a hero is ~1.4 squares tall | Front-view props from early packs, drawn 1:1 |
| 10 | Flat towns | Kit buildings: one roof plane of repeated tile, one wall plane of repeated brick, 2-3 small window rects; walls a 2-square brick band (Isdi, Iitanii shots, `artpass/shots/eqb1`) | `tools/buildings.py` lays kit pieces round a footprint and nothing else: no massing, eaves, ridge light, trim, base, weathering, clutter |

## Aims
| Aim | Test |
|---|---|
| Every pair that touches has art | `seams.js`: 0 sheetless pairs, bar a listed allowlist (water joins the renderer cuts) |
| Few grounds a view | p90 ≤ 4, max ≤ 6 in 11x16 views (road and water not counted) |
| Patches read as land, not tiles | No patch under 8 squares, no neck under 2 wide, no straight run over 6 squares |
| Buildings at figure scale | A one-storey house's eaves ≥ 1.5 heroes high; footprint ≥ 3x2 squares; a hero beside a door reads as able to walk in |
| Buildings read as built | Every building: roof lit by one light (upper left), eave shadow, trim at corners and base, varied openings, ground contact. No facade a flat repeat over 3 squares |
| Walls read as fortifications | Towers at corners and every 8-12 squares, crenellated walk, plinth, staining; gates as gatehouses |

## Order
State: open, doing, done, dropped (reason in Log).

### T: ground seams, free (code and data; from 2026-12-24)
| # | Item | State |
|---|---|---|
| T1 | `tools/seams.js`: per open place, sheetless ground pairs (count, squares) and the grounds-per-view census (11x16; median, p90, max, worst views). In `validate.js` as a warning; an error once T and G are done | done; `validate.js` warns |
| T2 | Worldgen refuses a plan type whose grounds (fill, patch, road, yard) include a pair with no sheet; the message names the pair. Lands with G1 and G2, when the five types pass | dropped (clean sheets: any pair meets) |
| T3 | Sites on the fill: a village's and a town's outside ground is its type's fill; grass only inside a town's walls or as a yard the site asks for (`town.yard`). Site outline rounded by noise, not a box. Lands with G2 (roads over each fill), so no new seam appears | done 2026-12-26 (plan towns; villages with V5) |
| T4 | Region leftovers to the plan: stamped open squares, PLAIN, hills (`hill` by type, done for some) and woods' floor take the plan type's grounds | done 2026-12-26 |
| T5 | Patch shape: after `pick`, close then open (3x3, two passes) on each patch mask; drop patches under `minPatch`; patches clear of roads by 2 (so road meets fill only) | done; clear of roads open |
| T6 | Road ground by type (`plan.types.<t>.road`): the road letter whose sheet is over the fill. Lands with G2 | dropped (the road has a clean sheet) |
| T7 | Re-census, shots at the bz_8_9 spots and `spots.txt`; send the user before and after | done 2026-12-26 |

### G: ground family, paid (after the hold; pro flat sets, 25 each)
Each plan type is a family: fill, patch, road, verge, town yard. Every pair in a family that touches gets a sheet,
chained to the fill so the fill is one tile everywhere (Standards: chaining, cut edges). Sets made pro, 64 px,
`boundary_amplitude` 0.15-0.25 (meandering edges, fault 6), style image = the fill's plain tile.

| # | Item | Est. |
|---|---|---|
| G1 | Fill/patch pairs as planned: KD savanna/soil, FB sand/bone earth, RC badlands/sand, DL dreaddirt/dry tussock, LS lavarock/crust **Dropped (clean sheets).** | 5 x 25 |
| G2 | Road over each non-grass fill: savanna, dreaddirt, lavarock, snow, badlands, moss (sand fills keep sand roads) **Dropped (clean sheets).** | 6 x 25 |
| G3 | The census's top joins left after T (by edges; now: jhill/moss 1443, hill/savanna 869, floor/swampgrass 1129, marsh/moss 635, limestone/sand 460, leafmold/marsh 388): art for those over 300 edges, a worldgen buffer for the rest **Done by clean sheets; left: 269 edges, 10 pairs (reedbed, glass, mangrove, rocks).** | ~6 x 25 |
| G4 | Canyon and plateau rock (fault 7): crag top as broken rock, boulders and scree (unwalkable look), in the mountain-tier family (`ART-IMPROVEMENT.md` Mountains) **Done: broken rock, a granite set, stones and moss on top.** | 1-2 x 25 |
| G5 | Fill variety: 3 plain variants per new fill (`tools/plainvar.py`); per-type decor scatter (tufts, stones, litter) so no 64 px repeat shows **Done: variant rows, 41 grounds of small things.** | ~15 per fill |
| G6 | Wire, `seams.js` to 0, shots, QA (`ART-IMPROVEMENT.md` QA); merge **Done.** | free |

Risk: our fills were relifted after generation (`relift`, E pass), so a pro set chained on PixelLab's base tile won't
match byte for byte. Fix in the pull: replace the set's all-fill area with our tile and dither its 8 px ring
(`plainvar.py`'s method).

### V: village buildings: done 2026-12-26, free
Built from the towns' whole pictures by culture, not new props (V3, V4 dropped: nothing bought). `makeTown` (`tools/worldgen.js`): two rows
of houses on their footprints, a lane two wide, a green with a well and clutter, a marker beside each door; kits in
`w1-layout.yaml` `kits`. Roads go round a yard and enter by its own street.

| # | Item | Est. |
|---|---|---|
| V1 | Sizes from the door rule. Tallest hero sprite now 93 px (lizardfolk, 1.45 squares; re-measure every hero and follower sprite first). Door opening ≥ that, so ≥ 96 px (1.5 squares), as the kits' doorways; the wall above it to the eaves at least a lintel more, so a storey's front wall is 128 px (2 squares, the kit storey). Width at least door plus a bay each side. Each type's footprint is set from those minima and its use, then shown to the user on the pilot (D3) before rollout. Not `propScale` upscales: 1.5x blurs, 2x doubles the pixel and clashes with the 1:1 ground **Sizes as the Isdi pilot: houses 3-5 squares wide; doors about 50 x 76 (the door rule above).** | free |
| V2 | Footprints: a building prop blocks its footprint (anchor square + `none` squares, as kit buildings do); door square marked, path to it; worldgen site stamps leave room (lots, not single squares) | free |
| V3 | Regenerate by culture (human, orc, froglok, saurian, sarnak, frontier timber): 3-4 houses + inn + hall each, `create_map_object` basic, 1:1 at V1's sizes, kit view (ground 90°, walls 48.19°, as `create_building_kit`), one light upper left, muted to the ground (`bldgrade.py`) | ~40 objects |
| V4 | Yards and clutter as decor: fences, woodpiles, gardens, drying racks, carts, well; laid per house by a village recipe (data), not hand-placed | ~20 objects |
| V5 | Re-lay villages (hamlets ≥ 3 houses in a loose cluster with a lane; `G7` setbacks); shots; QA | free |

### B: town buildings, paid and code
From whole-building blits of kit planes to assembled buildings: massing, then roof, facade, base, contact, each a
layer `tools/buildings.py` composes from kit textures plus a decor library.

| # | Item | Est. |
|---|---|---|
| B1 | Massing: footprint split into a main block and wings (L, T, ell) by size; storeys vary along a street (C3 heights kept); roof ridge by the long side; neighbours differ in height or ridge **Dropped (whole pictures).** | free |
| B2 | Roof pass: two planes per gable (lit and shaded, one light upper left), hips and ridges from the kit's ridge pieces, eave overhang 8-12 px with a cast shadow on the facade, tile-course jitter and patching so no plane repeats **Dropped (whole pictures).** | free |
| B3 | Decor library per kit culture (`create_map_object` at kit scale): chimneys (3), dormers (2), windows (4 sizes, shutters, boxes), doors with surrounds and steps, awnings, signs, balconies, timber framing overlays, quoins, string courses, buttresses, downpipes, moss and grime decals **Dropped (whole pictures).** | ~25 per culture x 6 |
| B4 | Facade pass: bays by width; per bay a window or door from the library in a rhythm (ground floor different from upper); framing or quoins at corners; plinth band; grime gradient up from the base **Dropped (whole pictures).** | free |
| B5 | Ground contact: soft shadow (`mapview.js` sun already), drip line, clutter by use (crates at a store, barrels at the inn, anvil at the smithy) | free |
| B0 | Door rule audit: every kit doorway, closed-door art and landmark door ≥ the tallest hero sprite; list failures, re-roll in B3 **Done for Isdi (`housepic.py`).** | free |
| B6 | Landmarks bespoke: temple, keep, hall, guild, market hall per walked city (3-6 each) as `create_map_object` up to 400x400, footprint in the plan **Isdi done: hall, cathedral, keep, office, inn, shrine.** | ~40 objects |
| B7 | Roof fade: a figure behind a building shows through (roof and wall alpha near the party, or an outline). Taller buildings need it (none now: `mapview.js`) | free |
| B8 | Pilot Isdi (one street, inn square); shots beside `eqb1/isdi-in`; the user looks; then roll out by kit **Pilot built 2026-12-26; the user looks.** | free |

### W: city walls, paid and code
From the `wall_h_l|m|r`, `wall_v_n|m` band to placed pieces.

| # | Item | Est. |
|---|---|---|
| W1 | Wall plan in `citygen.js`: the wall line as segments; towers at corners and every 8-12 squares; gates as gatehouses (2 towers + arch); the walk kept walkable on top **Corners, T-joints, gate towers and arch done; towers along a run open.** | free |
| W2 | Pieces per wall material (7 walls): curtain run x3 (plain, buttressed, patched), square tower, round tower, corner tower, gatehouse (passage ≥ the door rule), wall end/breach. Face 2 squares with plinth, string course, arrow slits; crenel decor along both edges of the walk **Done in one set a material (25), Isdi; 6 materials left.** | ~9 x 7 objects |
| W3 | Foot of the wall: talus, grass and weeds, a drain or two; top: walk boards or flags, a brazier now and then | ~6 objects |
| W4 | Pilot Isdi's wall and gate; then the rest **Pilot built 2026-12-26; the user looks.** | free |

## Budget
The user, 2026-12-26: ≤ 2500 (stop at balance 7500), no character or NPC sprites. Estimates of 2026-12-20:

| Phase | Est. |
|---|---|
| T | 0 |
| G | ~425 (17 sets) + variants ~75 |
| V | ~60-120 |
| B | ~190-230 |
| W | ~70 |
| Total | ~820-920; check in at each phase's pilot |

## Decisions
| # | Question | Answer (the user, 2026-12-20) |
|---|---|---|
| D1 | Interim plan pairs before the art? | No temporary patches; fixes land whole (T2, T3, T6 land with G1, G2) |
| D2 | Village houses in the kit view? | Yes. Door at least a hero sprite's height |
| D3 | The drafted village sizes? | No. Sizes come from the door rule (V1); shown on the V pilot |
| D4 | Budget | None until the 2026-12-24 refill; 2026-12-26: ≤ 2500 |

## Log
| Date | Item | Spend | Result |
|---|---|---|---|
| 2026-12-20 | Plan written from the bz_8_9 shots, the census and the Isdi, Iitanii shots | 0 | |
| 2026-12-20 | D1-D4 answered: no stopgaps (T2, T3, T6 tied to G), door rule, sizes from it, wait for the refill | 0 | |
| 2026-12-26 | T1, T5, G4-G6: 41 clean ground sheets, 12 cliff sheets, new steppe, bare rock, cinder, leaf mould, mud, jungle floor, bog and thorn fills, 104 small things on 41 grounds. Sheetless edges 51% -> 1%. The caldera's rim and the snow pines laid in whole blocks (`walls.js` 0) | 880 with the next row | 68 views viewed |
| 2026-12-26 | B8, W4 pilots, Isdi: 16 whole-building pictures, doors raised to 96 px; walls, corners, towers, gate arch and keep from one set | above | Waits on the user |
| 2026-12-26 | Isdi's doors (the user: too narrow, some too tall): 8 widened by more of their own planks, 2 only lowered, 5 new doors set in (`cities.yaml` `doors`, for any town), a new jettied house. PixelLab draws a door into a wall in its own style from a mask (`pxsets.js` `into`), but asked for a doorway alone it gives the width to the stonework | 36 | 6 views viewed |
| 2026-12-26 | Isdi's doors 10-20% smaller (the user); in all 9 plan towns the marker in each doorway moved to the wall beside it; notice board, votive candles and training post for bounties, healers and trainers; Isdi's keeps are entered where their door is drawn | 6 | 9 views viewed |
| 2026-12-26 | The user's third note: markers out on the ground in all 9 plan towns; wall between doors and windows (timber house, 2 cottages, smithy, cathedral); inn's chimney and smithy's eaves whole; seams mended on 7 more; hall's door a plain round arch | 0 | all 16 pictures at 3-6x, 7 views viewed |
| 2026-12-26 | The user's fourth note: shadows from the wall's foot; no building against a wall or another in any of the 9 plan towns (7 re-laid by the rule, Moelra's streets moved a row); quick taps no longer zoom the page (`Bits.padTap`, `touch-action`). Also Isdi's shrine placed, its kings in stone (were the temple's lizard), Zhomelonga's buildings listed once | 2 | 12 views and a phone emulation viewed; zoom itself not tried on a phone |
| 2026-12-26 | Roll-out (the user's go-ahead): 8 towns given Isdi's work: ~60 whole pictures, 7 wall stones, doors, markers, open ground round every house, Zhomelonga's pyramid from its own kit, trodden yards with frayed outlines, no two alike side by side. | 271 | all nine towns viewed whole |
| 2026-12-26 | Ground: clean sheets for glass, mangrove, rocks, a rubble ground; sea, shoals and reeds are soft tints over one moving water; fort, Muulautlu, forest and canopy walls lost the fringe of their old ground; cliff shadows start at the drawn foot; ferries land where open water lies south, barge on the water; map planning 2.5 times faster, same result | 0 | 26 views viewed |
| 2026-12-26 | V: every village and hamlet re-laid from the towns' pictures (10 kits by culture), Karvar from a hand stamp to a kit, orcs' hovels and clutch-houses; 7 sites moved for room; desert roads the plain path, not sand on sand; roads keep out of yards | 0 | every site viewed |
| 2026-12-26 | Decor: no land plants in the shoals (69 stood there); stepping stones and sea rocks lose their pale ring; a cenote's rim is topped with the limestone round it, its stray white bar gone | 0 | 4 views viewed |
