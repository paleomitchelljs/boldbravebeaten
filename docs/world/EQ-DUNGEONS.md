# EQ dungeons

The user, 2026-12-17: six EverQuest dungeons' synopses (`~/Dropbox/Personal/eq/zones/synopses/`, local) to the nearest
built dungeons: maps, layout, decor, palette; a quest a zone, playable from two ways in; three narratives that link
zones; a TTRPG write-up a zone (screenshots, monster cards). Budget ≤ 500 PixelLab. The bible keeps the content
(rooms, people, plot); EQ gives the form (shape, decor, palette).

## Mapping
| EQ zone | Dungeon | Places redrawn | How | Tileset |
|---|---|---|---|---|
| Solusek's Eye, Nagafen's Lair | Exeomo mine | `ember_lair` (Nagafen's octagon, stair to the raised floor), `ember_lake` (lava oval, causeway, island tower), `ember_warrens` (kobold galleries, lava rivers) | traced | `eq_sol`: `ember_basalt` regraded to Sol's grey-violet basalt and red lava; all 15 Exeomo places |
| Upper, Lower Guk | Drowned Ingouma 3-4 | `ingouma_silt` (Lower Guk west: river in, tunnel knot), `ingouma_throne` (east: the room chain as the Seats of the Kings, round cavern and dais) | traced | `eq_guk` (new): mossy flags, jade water, cobble walls |
| Kaesora | Ngoumigami 2-3 | `ng_strata` (shaft, tunnels), `ng_house` (earth cavern with five octagon rooms; marble hall and apse) | traced + rooms drawn | `eq_kae` (new): earth `∷`, green marble `.`, layered rock |
| Veksar | Omomi 2 | `omo_market` (30×13 → 60×46: walled lower town under fallen rock, plaza, temple-house steps, black water, sea-arch) | hand-laid (Veksar's top-down is roofed) | `eq_vek` (new): slimed slabs, black water, niche walls |
| Lost Temple of Cazic-Thule | Lost temple | `temple_sewer` (round cisterns, cross bridges), `temple_maze` (square spiral), `temple_deep` (cave web, pools) | traced; maze generated | `eq_caz` (new): tan sandstone, teal cisterns, sandstone walls; court, pyramid, palace, ritual keep the temple sets (CT props added) |
| Permafrost (the user, 2026-12-18) | Ice fortress 1b-3 | `ice_warrens` (north: open ice caverns, boulders), `ice_hold` (middle: ice tunnels round the giants' stone halls `⊟`), `ice_court` (south-east: tunnels, the pod corridor as the Garden of the Kept, the emblem octagon as the Court, the U-hall as the Cold Vault and library) | traced | `eq_ice` (new): glacier ice floor and walls, giants' stone floors; `eq_ice_hold` the same with masonry walls (mixing both walls in one map broke the cliff shapes) |
| City of Mist | Shegambea 3 | `sg_hall` (walled compound: octagon pavilions, central audience hall, moss courts, east gate), `sg_gardens` | hand-laid from the compound plan | `eq_mist` (new): slate halls, moss courts `,`, limestone walls |

Not redrawn (bible or prototype interiors kept): Exeomo's other 11 places, Ingouma's surface (overlay), Ngoumigami's
Dune Town, the temple court, pyramid, palace, ritual chamber, Shegambea's wards and city (overlays), Omomi's mole.

## Tools
- `tools/eqtrace.py`: synopsis layout map → rows (rock, floor, water, lava).
- `tools/eqmap.py <spec>`: trace or hand-lay, letters, props, diagonal fix, joins; writes `map` and generated props
  (keys `ⓐ-ⓩ ①-⑳`) into `places.yaml`. Specs: `assets/wip/eqdungeons/maps/<place>.py`.
- `assets/wip/eqdungeons/square.sh <place...>`: `tools/squarewalls.js` written back. Run after eqmap.
- `assets/wip/eqdungeons/{fetch.sh, build.py, tilesets.py, solgrade.py}`: art; `tilesets.py` writes the `eq_*` block
  between markers in `data/tilesets.yaml`.
- `tools/legendlist.js <place...>`: legend letters and squares.
- Engine: a legend `note` may `starts:` a quest (a clue at the second way in); validated.

## Quests
| Quest | Zone | Way in A (starter) | Way in B (starter) |
|---|---|---|---|
| `red_ledger` | Exeomo | Ore Road gate (`factor_bulale`) | north-rim chimney (`chief_mboa`) |
| `drowned_names` | Ingouma | Down Stair (`umiwia`) | Last Door from the Tithe Road (note `z`, `ingouma_throne`) |
| `the_examination` | Ngoumigami | Colony Shaft (`sambuuz`) | Sea Cave (`ng_burynai`) |
| `strangers_eye` | Lost temple | the breach (`thaarnou`) | the outfall (note `Q`, `temple_sewer`) |
| `false_lights` | Omomi | ruin stair (`omomi_smuggler`, note `n`) | sea-arch (note `N`) |
| `rivers_winter` | Ice fortress | Giants' Stair (`ari_naar`) | Blue Warrens (`hohima`) |
| `the_audience` | Shegambea | Petition Gate (`lantern_watcher`) | drains up through the Fever Gardens (note `Q`, `sg_gardens`) |

## Doors on the open world (the user, 2026-12-17)
Each way in is a door built into a landmark, after the connecting EQ zone: `art/worldtiles/w1/eq-doors.png`, w1 props
`door_*`, sprites set in `assets/world/w1-layout.yaml`. A front-facing door stands on the square south of its rock or wall.

| Entrance | Prop | After |
|---|---|---|
| Exeomo Mine Mouth (`K`), Cinder Caves (`M`) | `door_minemouth` (timbered, in the volcanic face), `door_gobcave` (skull-posts) | Lavastorm's way into the volcano. Both now on the rim's south face (`[4, 15]`, `[-3, 15]`): the only face a front-facing door fits; the Mine Mouth was on the east foot |
| Ingouma Down Stair (`ι`) | `door_wellstair`: a well-stair sinking into the shallows inside a ring of froglok spires | Innothule's spires round the sunken pit |
| Ngoumigami Colony Shaft (`ᛅ`), Sea Cave (`ᛍ`) | `door_colonnade` (buried colonnade, winch), `door_seacave` | Field of Bone's ruined colonnades |
| Lost temple maze gate (`б`), sewer grate (`в`) | `door_fearface` (cut into the temple wall, one row north), `door_cistern` | Feerrott's fear monument |
| Omomi ruin stair (`O`) | `door_pavilion`: a broken octagon pavilion, the stair in its middle | Lake of Ill Omen's sunken pavilion |
| Ice fortress Giants' Stair (`ᚠ`), Blue Warrens (`ᚡ`) | `door_icegate`, `door_icehole` (both already at the head of notches cut into the glacier, bz_7_7) | Everfrost's way into Permafrost |
| Shegambea Hall stair (`ᛘ`), Quarry Scar drain (`ᛕ`) | `door_gatehouse` (now against the First Wall), `door_drain` | Emerald Jungle's ruined gateways |

### Blended into their ground (the user, 2026-12-18: the first doors read as pasted rectangles)
Each door is now painted into the real map round it: `assets/wip/eqdungeons/blend/` `capture.sh` (two shots per door:
sprite none, a marker; the camera centres the party two squares south, so the door square sits at the same screen
square) → `locate.py` (192 × 192 ground crop: one square either side, 1.5 above, half below; the 576-wide scene for
context) → `mask.py` (white = paint) → `upload.sh` → `inpaint_image_pro_flash` (6 each; the crop with the scene as
context; outside the mask byte-for-byte) → `decals.py` (only changed pixels kept; water doors also drop water-coloured
pixels so the lake still moves) → `art/worldtiles/w1/eq-door-decals.png`, w1 props `blend_*` laid at (-64, -96) from
the door square (the sea cave -64, -64). Legend `shadow: false` (new, `src/ui/game/tilemap.js`): no ground shadow.
Repainted 2026-12-18 (the user: did not match): `icehole` (now a low ice face with the mouth at its foot; decal trimmed to
the notch's width, `decals.py` TRIM), `gobcave` (one ash fan, no strip). Shadows: none drawn under any door decal
(`shadow: false`). The `door_*` objects stay in the sheet, unused. Open: the drain (ISSUES F-EQ3); worldgen scatter can land on a decal (a fallen column across
Omomi's pavilion); a crop re-shot after a terrain change needs a new inpaint.

## Clues
No diary notes (the user, 2026-12-17): clues are inscriptions, carvings, mosaics, tallies, tomes, or letters on a person or
in a desk. Replaced: the Strata's dig journal (now the Keeping's quartering roll, a civic register), its journal page
(now the ossuary's plague seal), the Maze's water-stained journal (now a builders' relief of oil poured on a statue's
joints; good `maze_journal` removed).

## Linking narratives
| Quest | Zones | Bible |
|---|---|---|
| `three_witnesses` | Ngoumigami, Ingouma, Ice fortress, Exeomo | `story.md` the three witnesses |
| `rite_of_rest` | Lost temple, Ingouma, Shegambea | `dungeons_road_wastes.md` the Rite of Rest |
| `fever_road` | Ngoumigami, Omomi, Shegambea | `dungeons_dead.md` the Plague arc |

New flags: `exeomo_vent_taken`, `exeomo_red_asked`, `ig_deep_entered`, `ig_names_told`, `ig_drowned_sung`,
`temple_outfall_in`, `omo_ruin_stair`, `omo_arch_in`, `omo_temple_read`, `omo_told`, `rest_rite_learned`,
`sg_rest_offered`, `fever_venril_asked`.

## Art
| Item | Gens |
|---|---|
| 10 pro tile sets (floor-over-lower and wall: Guk, Veksar, Kaesora, Mist, CT) | 250 |
| 91 map objects (Guk 16, Veksar 16, Kaesora 16, Mist 12, CT 8, Sol 12; 3 re-rolls: guk_idol, guk_deadfrog, caz_monument; mist_fern dropped) | 83 |
| Doors: 10 + 4 re-rolls (`door_minemouth`, `door_seacave`, `door_colonnade`, `door_fearface`) | 14 |
| Total, first allotment (balance 528 → 181) | 347 |
| Permafrost (the user, 2026-12-18: the remaining ≈157): 3 pro sets (ice floor over stone, ice wall, giants' masonry wall), 22 objects (props, 2 doors, set-pieces, 1 re-roll: `ice_idol`; `ice_cradle`, `ice_roost` unused) | 97 |
| Total (balance 181 → 84) | 444 |
| Door blends: 12 `inpaint_image_pro_flash` (the user, 2026-12-18) | 72 |
| Total (balance 84 → 12) | 516 |
| Repaints: `icehole`, `gobcave` (2 × 6) | 12 |
| Total (balance 12 → 0) | 528 |
| Sol palette regrade | 0 |

## Pace
`tools/pace.js` (2026-12-17): every walkable square reached on all 11 checked; steps to see all: Deep Throne 1268,
maze 1146, Silt Halls 1027, Strata 736, cave web 638, warrens 597, sewers 537, Omomi 368, lake 215, gardens 179,
lair 140, Far House 1231, Green Hall 629, Blue Warrens 480, Giants' Hold 665, White's Court 477 (at 10 s a step, 0.4-3.5 h: inside a day an area).
Walls: `square.sh`, then `square2.sh place:ground` (against lava, water, moss), then `wallfix.sh` (`tools/wallfix.js`:
pair and triple flips, no cut-offs, no new diagonals); `tools/walls.js`, `tools/diagonals.js` clean.

## Open
- The user's look: maps, palettes, props (judge by shape, spacing, repeats).
- Not built: the Song Stone proof (the verse is a topic), the sea-arch breath limit, the drowned depth terrain.
- Monster sprites wanted (no `create_character`): zone books list stand-ins.
