# Zones (EQ zone redesign)

The user, 2026-12-16: retile and redecorate the overworld after 22 EverQuest zones' synopses
(`~/Dropbox/Personal/eq/zones/synopses/`, local). Zone = a worldgen band (`w1-layout.yaml`, `z_*`) over the nearest slots:
ground rules plus its own prop `scatter`. No impassable groves. Budget ≤ 500; spent 216 (balance 744 to 528).

Ground (2026-12-19): the region plan's (`plan:`, `docs/world/region_plan.tex`); the zones keep their props only.

## Mapping
| EQ zone | Slots | Ground | Props (new in bold) | EQ density¹ |
|---|---|---|---|---|
| West Karana | bz_5_3, 5_4 | grass, flowers | **karana_tree, hill_tree, haystack, scarecrow, fence_rail** | 26 |
| North Karana | bz_6_3, 6_4 | grass, dry | **karana_tree**, granite, outcrop | 29 |
| South Karana | bz_7_3, 7_4 | grass, dry | rathe_spire, outcrop, **commons_tree** | 32 |
| East Karana | bz_8_4, 7_5 | grass | granite, outcrop, boulder | 13 |
| West Commonlands | bz_6_2, 7_2 | grass, sand 22% | **commons_tree, sandrock** | 69 |
| East Commonlands | bz_6_1 | grass, sand 35% | **commons_tree, sandrock**, acacia | 45 |
| Gorge of King Xorbb | every `gorge` floor (G, H) | as is | **gorge_rock, mushrooms** | 14 |
| Innothule | bz_3_8, 2_8 | marsh, **swampgrass** 40% | willow, mossdead, **sonh_mosstree** | 95 |
| Swamp of No Hope | bz_2_6, 3_7 | marsh, **swampgrass** 55% | **sonh_tree, sonh_mosstree** | 60 |
| Feerrott | bz_4_6, 4_7, 3_4 | floor, **leafmold** 50% | **feer_tree, ogre_totem** | 62 |
| Emerald Jungle | bz_3_5, 3_6, 2_5 | floor | **ej_giant, vine_ruin**, rainforest, kapok, strangler | 270 |
| Lavastorm | bz_5_8 | ash, **lavarock** 50% | **lava_spire, steam_vent, ember_mound** | 38 |
| Burning Woods | bz_6_7, 6_8 | **charred** 50% | **bw_tree, burnt_tree, ember_mound** | 42 |
| Dreadlands | bz_5_6, 5_7, 6_6 | badlands, mesa, **dreaddirt** 50% | **dread_rock**, rusttree, **bonepile** | 18 |
| Field of Bone | bz_4_4, 4_5, 5_5 | sand 40%, badlands 30% | **bone_tree, ribcage, bonepile**, skull | 26 |
| Everfrost | bz_7_7, 8_7 | snow, tundra, snowwoods | **snow_pine, ice_boulder** | 10 |
| Cobalt Scar | bz_9_2, 9_3 | shore rocks | **scar_rock, shipwreck**, sea rocks | 3 |
| Wakening Lands | bz_7_8, 8_6 | **wakemoss** 50% | **bloom_tree, lichen_tree, wood_spire, mushrooms** | 141 |
| Greater Faydark | bz_8_5 | grass, floor | **fay_giant, fay_platform, mushrooms** | 93 |
| Warslik's Woods | bz_5_9, 6_9 | grass, heath | **kunark_pine, stilt_hut** | 39 |
| Firiona Vie | bz_6_10, 7_10 | grass, sand | **coast_pine, obelisk, fallen_ruin** | 17 |
| Highhold Pass | bz_7_9, 8_9 | grass, hill | hp_pine, granite, scree | (town) |
| Mountains of Rathe | bz_8_2, 8_3 | grass (dry 50% back to grass), hill | **hill_tree**, rathe_rock, rathe_spire | 30 |
| Stonebrunt | bz_3_9, 3_10 | floor, mountain | **bamboo**, rainforest, kapok | no synopsis |

¹ Object placements per million square units (synopsis "Object types / placements" over its size). Solid-prop rates
scale with it from the Karanas (~0.01 a square) up to Emerald Jungle (~0.11).

## Built
- Worldgen: band `scatter` (by class, over the region's), `boxes` (several rectangles); a scatter band without `wander`
  doesn't take foes. Exit letters 7 to 10-11 a side (an edge with more grounds lost its ways across).
- No groves: `forest`, `oakwood`, `pinewood` to walkable `woods`; `snowwood` to `snowwoods` (⍊, snow, spruces). Canopy
  walls 184 to 18 slot-% (left: site stamps, bz_2_7 jungle edge, bz_8_7 Ice fortress pines).
- Grounds (pro sets, 25 each): `charred` ⊛, `wakemoss` ⊹, `dreaddirt` ⊜ (2nd try; 1st read as paving), `lavarock` ⌬
  over grass; `leafmold` ⋇ over floor; `swampgrass` ⋮ over marsh. Fills regrounded; rims recoloured (`tools/rimfix.py`);
  charred lifted x1.45, leafmold sat x0.62.
- Props: 40 `create_map_object` (karana_spire 2 tries rejected: brick tower), `assets/wip/zones/objects/pack.py` to
  `art/worldtiles/w1/zone-props.png`.
- Thornscrub to grass in Wakening and Highhold (grid-patterned old set).

## Shots
`assets/wip/artpass/shots/zbefore2`, `zafter` (views `z-*` in `spots.txt`); side by side `assets/wip/zones/ab-{1,2,3}.jpg`.

## Open
- The user's look (ISSUES P16).
- Firiona view sits by a building; Wakening's south edge is a stone road (existing).
- Left 284 of the 500: re-rolls after the look.
