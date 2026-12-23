# Art improvement (world ground, cliffs, towns, renderer)

**Superseded 2026-12-22 by `ART-PLAN.md`** (open items moved there; this file is history and logs).

From the user's art-direction brief (2026-12-08, "Comprehensive World Art & Rendering Overhaul Plan"). Supersedes the
overhaul's wave 3 and phase 2 tail (`ART.md` "Ground overhaul") and the town art pass's open items 1-5, 7 (`ART.md`
"Town art pass"). Earlier state, pipeline and lessons: `ART.md` "Phase 1 state", "Renderer (tiler) items".

**Session use:** take the first open item in "Order"; do it; set its State; add a Log line (date, item, spend, result,
issue). One phase merged at a time, after QA. Rejections and changes to the brief: "Decisions" (don't re-open).

**Aim:** figures read over the ground; clear elevation. Anchors: the 8-direction figures, map-object trees and props.
The user is writing new art guidelines (2026-12-15): no new art work until they land.

## Budget
Balance 2161 generations (2026-12-08); refill 2026-12-24. The brief's budget (~2000 now plus the refill) replaces
the overhaul's floor (1981).

| Phase | Cap | Stop at balance |
|---|---|---|
| A ground | 650 | 1511 |
| B cliffs, water edges | 800 | 711 |
| C towns, decor | 700 | 50 this cycle; rest after the refill |

Check `get_balance` before each batch. Never `create_character`. Map objects and kits are allowed (`PIXELLAB.md`).

## Standards (every new ground, cliff or edge request; rewritten 2026-12-15)
Looks (palette, texture, edge shape) are set per biome from its references (E), not by fixed prompt strings.

| Rule | Detail |
|---|---|
| Light | One light, from the upper left. No mirroring of anything with baked shading |
| Edges | A set standing on another ground: clean cut edges (transparent outside), no baked rim of one ground |
| Walkability | Unwalkable ground must look unwalkable; walkable must look walkable |
| Visible | A change must show in a side-by-side |
| Chaining | Chain a set to the ground it really meets; not to root grass by default (that tints rock green) |
| Swatch | Flat colour, never a textured tile (a textured swatch copies its texture) |
| Near-same grounds | Flowers, tallgrass, clover: decor (C5), not sets |
| Replace whole chains | A half-replaced chain seams; old sheets stay until their chain is done |

Dropped 2026-12-15 (biased every set one way): the fixed strings "crisp dark top lip, layered horizontal rock strata"
(cliffs: sheer walls, flat tops), "soft organic feathered blend, no bank" (no raised ground), "all features under 12
pixels" (no large rock forms), "muted earthy mid-tones" (all grounds one mud; recolours unseen), root-grass base for
every set, one of three style images only.

Mountains (the user, 2026-12-15; target picture `assets/wip/artpass/target/mountains-terraces.png`, local):

| Piece | Rule |
|---|---|
| Slope | Unwalkable face. Several art options per material (height, steepness, colour), stackable into complex structures |
| Ledge | Walkable band. A slope above and below it, neither crossable |
| Taper | Some mountains walkable lower down; toward the tip, ledges give out: the top is unwalkable |
| Look | Terraces with built-stone faces (columnar granite, stacked sandstone), lip on top, talus at the foot; curved outlines; faces on the south side only; one light |

| Access | A ledge is reached by stairs (cut in a slope), ramps (a slope gentle enough to walk, at a spot) or passes (the ledge opens to open ground at an end). Caves later, as extra dungeon entrances and exits |

Open questions (not settled): the 2x2 cliff block rule (`cliffLetters`, `worldgen.js`; boxy outlines); `flip` on
shaded grounds (hill, jhill: mirrors their light); `terrain.minPatch` 8 (no small outcrops); real elevation in the
renderer.

## QA (before merging a phase)
1. Test shore: each new sheet on `tools/testshore.py` (S3) beside a dark and a light neighbour. Reject a dry set with a
   dark outline or a visible 64 repeat.
2. 16 views (`assets/wip/artpass/spots.txt`): `tools/artshots.sh <round>`, contact sheet against the last round.
3. Hours: the 16 at 08:00, 18:30, 00:00 (torch), fog on (S4).
4. `node --test`, `node tools/validate.js`. Send the contact sheets to the user.

## Order
State: open, doing, done, dropped (reason in Log).

### S: setup (free)
| # | Item | State |
|---|---|---|
| S1 | Style images: `style-shore` (= `family.png`), `style-flat` (savanna-over-grass border, no outline, + flat swatch), `style-cliff` (mesa strata + swatch). `assets/wip/overhaul/style.py --ref shore|flat|cliff` | done |
| S2 | `tools/plainvar.py`: plain variants for a ground. `create_tiles_pro` style mode (style image = the ground's plain tile, 16 cells, 15 gen) → pick 3-4 → palette-match to the base tile → keep the base tile's outer 8 px ring, dither 4 px into the new interior (seamless with the plain tile and every edge tile) → append to the sheet as extra all-upper tiles (`variants`, `vary`: existing tiler support) | done |
| S3 | `tools/testshore.py SHEET`: the sheet as a 12x12 blob map on its lower ground, plus beside one dark and one light third ground | done |
| S4 | `artshots.sh`: an hour argument; fog on for the hour rounds | done |

### A: core ground (cap 650)
| # | Item | State |
|---|---|---|
| A1 | Re-roll with `style-flat`: salt/sand, badlands/savanna (dark green rim: confirmed), limestone/floor (mild) | done |
| A2 | Cenote rim: limestone over grass, limestone over mesa (white ring at rims) | done |
| A3 | Old borders: floor/marsh, grass/sand, grass/bog, grass/moss, floor/sand (`style-flat`; grass/sand `style-shore` if it is a beach) | dropped |
| A4 | Moss/floor: deep emerald-olive cushions, damp sheen; must not read as grass | done |
| A5 | Swamp water/lake: peat-brown olive, duckweed, lily clusters. Check the views first: kept in phase 1 | dropped |
| A6 | Plain variants (S2), 3 each: grass, floor, savanna, sand, limestone, snow, ash | done |
| A7 | Wire, re-shoot, QA; merge | done |

### B: cliffs and water edges (cap 800)
| # | Item | State |
|---|---|---|
| B1 | `mesa` (the benchmark): check it in the views; re-roll with `style-cliff` only if it fails the test shore | done |
| B2 | Cliff family, all from `style-cliff`, 25-tile `create_topdown_tileset` cliff format (what the tiler reads): slate crag (replaces gcliff2 crag, cledge, csummit), chalk (pale cream-taupe strata; replaces `chalk` brick), basalt (charcoal strata, warm veins; replaces `basalt`), earthen terrace (umber soil, roots; hills, town terraces) | done |
| B3 | Wet base and foam where a cliff corner meets water, sea or shallows. Free first: a procedural strip in the tiler (darkened rock band + 2 px foam line from the shore set's foam colours). Paid only if weak | done |
| B4 | Coastal boulders: `create_map_object` clusters with their own shallow-water and foam ring; replace boulders on sand squares | done |
| B5 | Reeds: river-edge reed band (`reeds`, `reedbed`) to map-object edge sprites + a clean grass/river set | done |
| B6 | Retire old crag, chalk, basalt sheets from the w1 tileset; wire, QA; merge | done |

### C: towns and decor (cap 700)
| # | Item | State |
|---|---|---|
| C1 | Isdi kit re-roll (`create_building_kit`): rough granite ashlar, staggered courses, small deep windows; flat shingle roofs with eaves. Replaces the slit-window walls and cylinder roofs (`ART.md` town items 1, 2) | done |
| C2 | Town ground sets chained to root grass and floor: worn cobble road (low contrast, dirt in the joints), packed dirt and gravel lane, low curb/plaza trim. Replace `pave-granite` where it reads hard | done |
| C3 | Facade height by storeys (C-decision): 1 storey ≈2 squares, 2 storeys 3, civic and towers 4. `tools/buildings.py` | done |
| C4 | Street props (`create_map_object`): stalls, benches, lamps, hitching posts, hanging tavern sign; placed per town in `cities.yaml` | done |
| C5 | Decor sprites 16-48 px: wildflower clusters, savanna tufts, clover, pebbles, ferns, cattails. Replace the flowers and tallgrass wang patches with `decor` scatter (G4) | done |
| C6 | Other kit towns (Iitanii, Edhavab, Moelra, Zhomelonga, Ixiumu, Jiynaash check): C1-C4 per town | done |
| C7 | Wire, QA; merge | done |
| C8 | Leftovers (the user, 2026-12-09): kit doors, Emagrip roofs, Iitanii wall | done |

### E: EQ biome pass (the user, 2026-12-15; cap 600, stop at balance 479)
Biomes pull palette, texture and objects from the user's EverQuest zone synopses (local:
`~/Dropbox/Personal/eq/zones/synopses/`, not in git; make online-only files available offline first). Figures stay
the style anchor. Old art: `assets/archive/overworld-2026-12-15/`. Before shots `shots/eq0`, views `jungle`, `jungle2`,
`swamp`, `swamp2`, `erg` added to `spots.txt`.

| Biome | Zones |
|---|---|
| grassland | North, South, East, West Karana |
| jungle | Trakanon's Teeth, Emerald Jungle |
| swamp | Swamp of No Hope, Innothule |
| desert | North Ro, South Ro, Oasis; Dreadlands (a cold steppe: badlands, mud only) |
| mountain | Rathe Mountains, Highpass Hold |
| volcanic | Lavastorm |

Pipeline: `tools/eqsynopsis.py [biome]` (palettes, region palettes with main textures, distinctive textures and objects
→ `assets/wip/eqbiome/<biome>.json`, `-board.png`) → `tools/eqswatch.py` (EQ texture shrunk to 3-px clusters, mapped to
a region palette, beside `ref-flat`: the style image) → pro tileset chained as before → `ovsheet.py` → `reground.py`
(old fill out of every bordering sheet) → `tools/rehue.py` (old ground's leftover rims and variants by hue band) →
`tools/relift.py` (one colour map over a ground's sheets: `--gain` to lift, `--to=HEX,...` to an EQ palette ramp).
A recolour alone (`relift --to`) is free: try it before a re-roll when only the hue is off.

| # | Item | State |
|---|---|---|
| E1 | Jungle floor: Trakanon `junglefloor` (leaf litter, pale roots) over root grass; 2 tries, A kept; fill swapped in 17 sheets, red rims and variants rehued, lifted x1.5 so dark figures read | done |
| E2 | Desert sand: Ro ramp by `relift --to` over the 24 sheets holding the sand fill; erg and dunes one step darker and warmer (Ro canyon) so they still read apart | done |
| E3 | Objects (`create_map_object`, muted, `art/worldtiles/w1/eq-props.png`): rainforest tree, mossy boulder, Kurn pillar, Kurn wall (unplaced), willow, rotting stump, date palm, sandstone spire, rust-leaf tree; scatter in `w1-layout.yaml` J, G, D. Flat-top swamp tree rejected (purple-black) | done |
| E4 | Swamp ground: marsh already matches SoNH `swgd03`; no re-roll. Peat, mangrove, bog: check against SoNH, Innothule | open |
| E5 | Jungle: moss, jhill (orange laterite, not in Trakanon), canopy (`plain/jungle-canopy`) against EQ `jnt3` canopy; Kurn ruin floor (`jkurfloor`) as a paving set | open |
| E6 | Badlands, mud from Dreadlands `dreddirt`, `dredmud` (crack plates over 12 px repeat: try `relift --to` first) | open |
| E7 | Grassland (Karanas): grass fill to North Karana `pgrass2` olive (`relift --to --keep` over the 58 sheets holding it; grass tufts in `plain/decor.png` rehued); road (`west-road`) to South Karana `grydirt2` dirt; objects: granite slabs, granite boulder (G ground, hill) | done |
| E8 | Mountain: slate cliffs to East Karana/Highpass `hhdrock` granite (lifted x1.18); hill to Rathe `rgrass` hue (sat x0.5, x0.92); objects: dark Rathe crag, rock pillar, mountain pine, scree heap (H ground, woods, hill). Rock stays a recolour: the slate blocks' boxy shape is worldgen's, not the sheet's | done |
| E9 | Volcanic (Lavastorm): ash, crust, obsidian, basalt | open |

### F: structure (the user, 2026-12-15: colour mostly better; shape, spacing, edges, style still wrong)
Rule: flat ground colours with decor on top; every set that stands on another ground (cliffs, mesas, outcrops) has
clean cut edges (transparent outside it), never a baked rim of one ground. A change must show in a side-by-side.

| # | Item | State |
|---|---|---|
| F1 | Trees: solid props' chance scaled by grove noise (`worldgen.js` scatter: groves, glades; `woods` only thinned); bush, thicket, thornbush, stump, young palm, scree, granite slabs walk-through; scattered props stand off-centre by a per-square jitter (`mapview.js`, legend `scatter`) | done |
| F2 | Clean edges: `tools/rimstrip.py` on slate, red cliff, jungle cliff, chalk cuts; those cliffs `alwaysCut` | done |
| F3 | Buildings: `tools/bldgrade.py` (sat x0.6, value 0.1-0.8, grain) over `art/towns/`; facades still flat-on: re-roll kits that still stand out after the user looks | done (judge) |
| F4 | Mountains as stacked tiers (the user, 2026-12-15: peaks alone too uniform, shadows mixed, grey ground read walkable): three pro sets chained at `transition_size` 0.25, `step_slope` 1.6 / 0.6 / 0.4 (foot boulders over grass, raised crags, snow), `ov/mtn-foot`, `mtn-slope`, `mtn-snow`, all `alwaysCut`; greens out (`tools/degreen.py`); foot fill made rugged (`tools/rockfill.py` + `reground.py`; PixelLab's all-upper fill was flat gravel). Peaks (`massif`) only as toppers (density 0.1-0.22), not mirrored, no ground shadow. `#` out of the 2x2 cliff rule. Open: canyons (`crag` tiers, still slate), jungle and desert mountains, more topper sprites, slope fill rugged too | doing |
| F5 | Mesa: shrubs baked on its top in a grid (repeat, spill, blend); re-roll as bare rock top with cut edges, scrub as props | open |
| F6 | Desert view: a straight vertical seam through the dunes (in `eq0` too) | open |

### R: renderer and pipeline (free; interleave)
| # | Item | State |
|---|---|---|
| R1 | Triple corners: when a corner has three grounds A < B < C by rank, draw B's cut sheet over A, then C's cut over B, instead of one pair from `pickSheet`. Needs cut sheets on every set (R3) and no dark rims (A1) | dropped |
| R2 | Plain variants: pick by `hash(x, y, seed)` among the all-upper tiles (existing `variants`); `flip` kept only where it passed (grass, floor, marsh, moss, savanna, heath, tundra, badlands, hill, jhill) | done |
| R3 | `cutsheet.py --all`: a cut sheet for every wang sheet in the w1 tileset that lacks one | done |
| R4 | Foam pass for B3: corners where a cliff square has an orthogonal water neighbour | done |
| R5 | Night and dusk: after the hour multiply, a slate lift (`screen`, about `rgba(28,36,48,0.08)`, tune by shots) at dusk and night so dark water and basalt keep detail. Night tint toward slate-indigo | done |
| R6 | Contact shadows: figures and tall props have them; add to boulders and cliff bases (soft dark band) | done |
| R7 | Retire `tools/reground.py` once every re-grounded chain is replaced | dropped |

### G: worldgen (free; with the bible)
| # | Item | State |
|---|---|---|
| G1 | Sea to land: a shallows ring where the coast is not cliff, marsh, mangrove or harbour (per-coast class in data) | done |
| G2 | Beach between shallows and grass only where the bible's coast is beach; elsewhere grass/shallows (set exists) | done |
| G3 | Needles: a tool to list 1-square-wide cliffs and peninsulas; widen to 2 or remove. Rivers and roads: list, don't force | done |
| G4 | Decor scatter: Poisson-disc for C5 sprites; clear 1 square along roads and at doors | done |
| G5 | Dry buffers: limestone, salt, badlands get a 1-square buffer (mesa, savanna, hill) where the bible allows, to cut harsh triple corners | done |
| G6 | Shoreline reach: shallows are walkable already. Check in the lake view whether the half-square dual-grid offset keeps the party off the drawn shore; fix in the tiler (draw) not the rules if so | done |
| G7 | Town layouts (`citygen.js`): dirt and cobble streets (C2), 1-square setbacks (2 on the main street), prop clusters at walls and crossings; `tools/sitegaps.js` stays clean | done |

## Decisions (on the brief, 2026-12-08)
| Brief item | Call | Why |
|---|---|---|
| Shore style image taught dark rims | Kept | `style.py` used the root-B shore for every set. Salt and badlands have a dark green rim; limestone a mild one; tundra none (checked 2026-12-08) |
| "Morrowind / EverQuest palette" in prompts | Changed: material and tone words only | Game names don't steer a pixel model to a texture; phase 1 showed the material words and the style image set the look |
| Plain variants via `create_tiles_pro` anchored to edge pixels | Changed: the API can't anchor edges; S2 keeps the base tile's border ring and blends the new interior locally. One 16-cell call per ground (10-15 gen), not 3 calls | Seamless and cheaper |
| Variant hash code in the brief | Changed: the tiler's `hash(x, y, seed)` and `variants` | Already exists |
| Wet base as an alpha-masked wang overlay (PixelLab) | Changed: procedural first (B3) | Tiles tools paint a checkerboard for transparency; a strip drawn by the tiler follows any cliff |
| Cut sheets "vs Tile 0, RGB distance < 8" | Changed: `cutsheet.py`'s method (the all-lower tile by mask, flood from lower corners) | Index 0 is not the all-lower tile in PixelLab order; a bare colour test cuts upper pixels that match the lower |
| Shallows buffer, sand buffer on every coast | Changed: by coast class (G1, G2) | The bible's land wins (CLAUDE.md); cliff, marsh and mangrove coasts have no beach |
| 2-square minimum for rivers and roads | Changed: list first (G3) | Streets, paths and streams are 1 wide by design; needles of cliff and land are the fault |
| Shallows walkable with a cost | Changed: G6 | Shallows (`_`) are walkable already; the issue, if any, is the drawn edge |
| 3-4 square facades | Changed: by storeys (C3) | Figures are 1.3 squares (ruled scale); a 1-storey house with a 3-square face dwarfs the door |
| 2-square street setbacks | Changed: 1, 2 on the main street (G7) | Towns are compact walled clusters; 2 everywhere spreads them past their sites |
| Lift after or before the tint | Changed: lift after the multiply | Lifted first, the multiply crushes the lift again |
| Follower spacing | Done already | `explore.js` `scene()` (town art pass) |
| Contact shadows | Partly done | Figures (`shadow`) and tall props (foot pool) have them; boulders and cliff bases don't (R6) |
| Lighting "in the chunk baker" | Changed: the frame's hour pass in `mapview.js` | There is no chunk baker; one multiply over the drawn frame |

## Playtest bugs (the user, 2026-12-12)
The user's overworld shots, described by Gemini with proposed fixes (fixes taken as proposals). Shots before/after:
`assets/wip/artpass/shots/bugs/`, `bugs2/`, `crypt/`.

| Report | Cause | Call |
|---|---|---|
| bz_9_2 22,13 ruler-straight sand edge, V-notch | Two-wide sea slot between Kajam's fit ring and the cliffs | worldgen `inlets`: still water one or two wide between banks becomes land (731 squares); fit-ring noise finer, unclamped |
| bz_9_2 9,20 U-shaped sand slot, water meets dirt | One-wide sea slot | Same |
| bz_9_2 22,13 bridge into a cliff; bz_8_6 staggered bridges | `fixDiagonals` opened water between corner-touching land as one-square bridges; road search turned on water | Search state is square and heading: no turn on water (bridges straight bank to bank); `fixDiagonals` makes the square bank; no shoal beside a bridge. Bad runs 36 of 81 to 23 of 49 (the rest stamps: Ingouma, Inggomi, orc camp) |
| bz_9_4 2,18 cyan box with grey cutout | `spits` made stream shallows inside a lake (streamlake sheet) | By a lake, spits become shoal (drawn as the lake) |
| bz_8_7 0,47 water box under a banyan | A lone shoal square amid hill and moss | Ponds of one or two still squares filled (399) |
| bz_9_3 4,0, bz_8_7 boulders in tan boxes | Mountain tiers drawn with gledge/gsummit (legacy sheets) | Tiers laid in whole blocks (as the canyon's); ledge, summit drawn as slate stacked on the rock. Gemini's map-object boulders not needed |
| Deep sea static, hard seam to shallows | Sea a static sheet over animated lake water | Sea is a tint (`tools/seatint.py`) over the lake's animation (tileset `animUnder`); ranked under the shores |
| bz_8_2 42,9 acacia stump | Camera: the trunk on the view's top row, canopy above the window | Not a sprite fault; no change |
| bz_7_2 14,37 identical houses, no foot shadow | One facade per kit size | `buildings.py`: window gap moves with the variant, odd variants shutters, shade at the foot and under the eaves; all kit towns rebuilt |
| bz_9_6 1,11 roof wing on a corrugated wall | Moelra's wall tower (2 wide, by design) on the Emagrip civic kit (white dressed stone, `cities.yaml`) | No 2x2 rule needed. Wall face: re-roll the kit (PixelLab) or another kit: the user to rule |
| Bull crypt entrance small | A lone `door_south` on grass; layout `record` nested in `marks` | Temple of the Bull: `nb_temple` (Edhavab's dark stone shrine) over a solid footprint, door on the stair |
| Bull crypt exit vanishes | `U` had `sprite: none` (87 dungeon exits do) | `U` a door; every exit to an open place lets in daylight (`vision.daylight` 2) |
| Black cells in the dark | Unseen squares filled square by square | Under a light, unseen squares are a blurred mask in the fog layer |
| Tiny bogs drawn as dark boxes (found) | G-region swamp of 1-3 squares | Dried to ground (51) |

## Log
| Date | Item | Spend | Result / issue |
|---|---|---|---|
| 2026-12-08 | plan | 0 | Written from the brief; balance 2161 |
| 2026-12-08 | S1 | 0 | `style.py --ref` shore, flat, cliff; refs `assets/wip/overhaul/ref-*.png` (flat: savanna-grass top-left 256; cliff: four 128 crops of `mesa.png`, some scrub trees in) |
| 2026-12-08 | S3 | 0 | `tools/testshore.py`; third grounds swampwater (dark), snow (light). Salt-sand: dark green rim and 64 plate repeat plain (A1 confirmed) |
| 2026-12-08 | S4 | 0 | `artshots.sh ROUND --hour=HH:MM`: sets the hour, fog on. Night tint weak in the lake view (R5) |
| 2026-12-08 | S2 | 15 | `tools/plainvar.py`. Pilot: grass, style mode, 16 cells. Style mode ignores the palette (all brighter, saturated; cells 0-3 a dark bottom line). Fix: candidates matched to the base tile (luminance rank, then nearest base colour); ring 8, Bayer dither 4. Kept 0, 4, 9 (tuft cluster), 2 (pebbles); candidates `assets/wip/artpass/plainvar/grass/` |
| 2026-12-08 | R3 | 0 | Nothing to do: all 84 w1 wang sheets have a cut sheet on disk |
| 2026-12-08 | R5 | 0 | `lift` per part in `data/calendar.yaml` (dusk 0.08, night 0.12, slate), screen after the multiply in `mapview.js`; night tint to `[92, 104, 172]`. Effect small; the night reads light, not crushed: no further lift needed. Outdoors the light radius runs past the view, so fog doesn't show |
| 2026-12-08 | A6 | 60 | Variants (4 each, `vary` 0.35) on savanna, sand, snow, limestone; grass from S2. Style mode copies the base texture and adds one centre feature (pebbles, stone, tufts, twig); snow's are faint. Floor waits for A3 (its plain is `plain/jungle-marsh.png`). `tools/fetchtiles.sh` fetches a job; `plainvar.py --dry` previews all 16 |
| 2026-12-08 | A6 | 15 | Ash (old sheet, `--upper=6`): rock, twig, stalk, grit; twigs repeat, `vary` 0.2 |
| 2026-12-08 | A1 | 100 | `style-flat` (uploaded via `get_upload_url`; flat-tile prompt text in `upper_description`: `transition_description` is ignored at size 0). Salt/sand: off-white crust, no rim, kept. Badlands/savanna: rim gone, plainer texture, kept (bases.txt updated). Limestone/floor: try 1 reads as laid cobbles, try 2 ochre with a green rim: both rejected, old sheet stays; retry with A2 |
| 2026-12-08 | A2 | 100 | Chained to the limestone base (`upper_base_tile_id` 27169301: fill pasted, only the edge new), flat style. Over grass: soft pale edge, kept. Over savanna: try 1 green rim, try 2 ("no green edge", seed 1) clean, kept. Both `also` sheets on limestone. Cenote rings now blend; the dark line inside is the `cenote` cliff sheet (B). Limestone/floor try 3 (same chaining): green and yellow rim, rejected; floor's old sheet stays. Limestone's 64 slab grid shows; variants soften it |
| 2026-12-08 | A3 | 100 | Both fills chained, flat style: floor/marsh, floor/sand, grass/sand pass the test shore but in the views draw a bright pale-green or yellow halo round every patch; the old sheets (fills already matched by `reground.py`) read crisper. All three reverted (sheets in `assets/wip/artpass/rejected/`). Grass/moss: yellow ditch and moss reads as grass: rejected (A4 first). Grass/bog: bog has no base tile (colour only): skipped. Lesson: a test shore pass is not enough; judge borders in the views |
| 2026-12-08 | A4 | 25 | Moss over floor, flat style (`#36502a` swatch): darker emerald-olive, reads apart from grass; thin pale edge. `plain/grassmoss` regrounded to the new moss (its own all-lower tile as the old fill: 46%). bases.txt moss `e7cb0c96` |
| 2026-12-08 | A6 | 15 | Floor (on `plain/jungle-marsh.png`, floor's main sheet): leaves, pebbles, mushroom, stone. A6 done: grass, floor, savanna, sand, limestone, snow, ash. Tallgrass, heath, others: not in the brief |
| 2026-12-08 | R4, B3 free | 0 | `baseShadows` draws a wet band and a broken foam line where a cliff meets water (tileset `foam`). Weak in the cliffs view: the cliff sheets' drawn edge lies ~0.27 square outside the square with a grass lip; a straight dashed line beside it reads as drawn. `foam` left off in data (the line is in a comment). B3 goes paid (map-object or overlay) |
| 2026-12-08 | G3 | 0 | `tools/needles.js`: one-wide runs. w1: 284 `wall` (cliff), land between waters 155 sand, 113 grass, 35 floor, 34 heath, 33 marsh, 19 dunes, 18 rocks, 17 pave-basalt. Fixing (widen or remove in worldgen) open; check which `wall` needles are built walls before touching them |
| 2026-12-08 | R2 | 0 | The tiler's `variants` (position hash at `vary`) carries the A6 rows; `flip` unchanged |
| 2026-12-08 | B1 | 0 | Mesa in the mesa and cenote views: strata clear, no rim; kept, no re-roll |
| 2026-12-08 | A7 | 0 | 16 views at 08:00, 18:30, 00:00: `assets/wip/artpass/shots/a7{,-dusk,-night}-sheet.png`. Phase A merged: 430 of 650 spent |
| 2026-12-08 | B2 | 125 | Cliff style (`style/b2-*.png`), grass or sand base, transition 1.0. Crag pilot: slate top but yellow lip, brown face: rejected. Re-roll (seed 1, "dark grey lip, no yellow or pale rim, cool grey not brown"): kept as `plain/slate.png`, wired for crag, cledge, csummit, wall (gcliff2 retired from w1). Cut it with `cutsheet.py --cliff` (without: square grass blocks at water). Chalk: yellow grass top, brown face: rejected. Basalt: dark top, brown face, yellow lip: rejected (w1 basalt is flat anyway). Terrace (umber, roots): kept as `plain/terrace.png`, not wired (no terrain yet). Rejects in `assets/wip/artpass/rejected/`. Lesson: the cliff style image pulls faces brown; name the face colour and "no yellow rim" |
| 2026-12-08 | B2 chalk | 25 | Style image = the slate sheet + chalk swatch (`style/b2-chalk2.png`), seed 2, "cream not brown": pale grey-cream strata, olive top (the old chalk had a grass top too). Kept as `plain/chalk2.png` (cut `--cliff`), wired for chalk. Lesson: style from a kept cliff sheet, not `ref-cliff` |
| 2026-12-08 | A5 | 0 | Swamp pools in the marsh and mangrove views read dark teal-olive, not crushed: kept, no re-roll |
| 2026-12-08 | R6 | 0 | `mapview.js`: `baseShadows` (a 0.24-square gradient below each raised cliff face) and a tight contact pool under short free props (boulders, crates) |
| 2026-12-08 | B2 | 0 | Closed: slate and chalk wired; basalt not needed (w1 basalt is flat ground); terrace kept unwired until a terrain wants it |
| 2026-12-08 | B3 paid | 50 | Slate over the sea base (`f93b1090`, slate top `372a16a7` chained, style image = `plain/slate.png`), "dark wet base, thin broken white surf foam, no beach, no grass": clean foam, no rim. Kept as `plain/slatesea.png` (cut `--cliff`), an `also` sheet of crag and wall over sea, water, river. Lake base try: green grass rim, rejected (`rejected/b3-slatelake.png`). New tiler key `alwaysCut` (a cliff sheet always cut, so the moving water or the sea shows, not the sheet's own). View `seacliff` (bz_5_11): yellow grass lip on the sea gone |
| 2026-12-08 | B4 | 3 | `create_map_object` style-matched into lake water (128, oval 0.6): a boulder cluster, a sea stack, stones awash. Raw: indigo rock, neon cyan rings; muted in post (rock saturation x0.25, ring x0.35 and alpha 0.55-0.8; `assets/wip/artpass/b4/`). Props `searocks`, `seastack`, `seastones`; worldgen `coast` scatter (ocean or lake square beside land, G and H; H's shore boulders moved off the beach into it): 86 squares. Views `searocks`, `searocks2`. Short-prop contact pool shows faintly on the water |
| 2026-12-08 | B5 | 0 | Free. Grass over river: the `plain/reeds` bank sheet (dark ditch) dropped; the grass's water sheet, cut, draws the bank. `reedbed` redrawn as the stream's shallows set over the lake with reed clumps scattered (`decor`, `edge`; the west and desert reed map objects); was `reedbed.png`, a flat yellow slab. View `river` (bz_6_3) added. Issue: reed bands are straight one-square rows (worldgen `reedbed` rule): a G item |
| 2026-12-08 | B6 | 0 | Unreferenced sheets moved to `assets/wip/artpass/retired/`: gcliff, gcliff2, chalk, reeds, reedbed, root basalt (flat basalt keeps `plain/basalt.png`) |
| 2026-12-08 | B QA | 0 | 20 views (new: `seacliff`, `searocks`, `searocks2`, `river`) at 08:00, 18:30, 00:00: `assets/wip/artpass/shots/bqa{,-dusk,-night}-sheet.png` (a7 beside). `node --test` 409 pass, validate clean. Phase B merged: 203 of 800 spent, balance 1528 |
| 2026-12-09 | C1 | 20 | Isdi: house2's own pieces carried the slit pairs. Re-rolled both Barjiy kits (README settings, seed 7, "solid plain wall face, no windows, no slits"): `barjiy/house3` (rough granite ashlar, grey slate shingles), `barjiy/civic3` (pale ashlar, wave bands, muted slate-blue tile, was cobalt). Grates gone. Doors still bare black openings (kit doorway pieces) |
| 2026-12-09 | C2 | 50 | Chained to root grass, flat style (`style/c2-*.png`): `plain/cobble.png` (rounded setts, earth joints, soft edge) wired as `pave-granite` (Isdi only; now over grass); `plain/lane.png` (packed dirt and gravel) as terrain `lane`, not laid (G7). No curb set: the cobble's soft edge stands in |
| 2026-12-09 | C3 | 0 | `storeys` per building type (`cities.yaml`, `citygen.js` passes it, `buildings.py` lets in a plain-face band above the door and squashes the roof to d - storeys + 1 rows): picture and footprint stay d + 2 rows, layouts unchanged. Changed from the decision (civic 4 squares): storeys <= d, so d 2 civic is 3 squares (2 storeys); keep (d 3) 4. Isdi: large house, inn, office, hall, cathedral, tower 2; keep 3. Footprint growth tried first: no room between Isdi's streets |
| 2026-12-09 | C4 | 1 | Isdi already had stalls, lanterns, benches, trough, carts, sign (6.1). Added `hitching_post` (map object, w1 `props.png`) by the inn and in the caravan yard |
| 2026-12-09 | C5 | 0 | Free. New tiler key `as` (a terrain drawn as another; its own `decor` only): `flowers` as grass with wildflower clusters and single flowers, `tallgrass` as savanna with tall-grass clumps (tarn, desert map objects); were wang slabs. A plain `tile` left square steps and a savanna `wang` drew its grass rim inside the savanna: both tried, dropped. Views `meadow`, `tallgrass` |
| 2026-12-09 | C6 | 75 | Shot 8 kit towns (views `town-*`). Paving re-rolled flat over grass (`plain/pave-{brick,limestone,saurian}.png`): Iitanii brick, Moelra limestone (was glaring white), Zhomelonga and Sozhozengo sage flagstones. Sandstone, basalt kept. Emagrip kits graded (`emagrip/{house,civic}-g`: whites pulled down, warmed; free). `buildings.py` paints windows on two squares in three. Left: Emagrip flat grey roofs, Iitanii lavender-white town wall, kit doors bare black |
| 2026-12-09 | C7 | 0 | All towns rebuilt (citygen, buildings, worldgen, bundle). QA `shots/cqa-sheet.png` (day, dusk, night x 8 views): holds. Tests 409/409, validate clean. Phase C 146 gen |
| 2026-12-09 | R1 | 0 | Dropped. The tiler already layers it: B's corner is drawn (B over A), then C's sheet, cut wherever a third ground is below, over it. R1 only changes which of C's sheets: "always over B" changes 303 of 525,364 w1 corners, "majority, B on ties" 92. Shots (`shots/r1tc/*-z*.png`): limestone/savanna/grass, floor/marsh/sand, floor shore no visible gain; grass over sand and moss worse (grass-over-moss's pale rim laid across the sand). Code reverted |
| 2026-12-09 | R7 | 0 | Dropped: A3 kept the old re-grounded sheets (floor/marsh, floor/sand, grass/sand), so the chains are not all replaced; `reground.py` stays to keep them in step if a base fill changes |
| 2026-12-09 | G1 | 0 | `terrain.shoal` (worldgen, after the ferries): a sea square beside land becomes `⋍` Shoal (rules.yaml: wadeable, fight `shallows`, drawn as the lake's `water`), unless beside a cliff, swamp, mangrove, a stamp or a town margin, or frozen: 2369 squares. First tried the stream's `shallows` set: a flat bright cyan band, rejected; the lake water is native to both the sea and the sand sheets. Sea rocks now sit one off the shoal. Shots `shots/g1b`, `g2` |
| 2026-12-09 | G2 | 0 | `terrain.beach: {relief: 0.5, arid: 0.25}`: the coast sand pass only where the land's relief (cells, km) is under 0.5 or it is drier than 0.25. The bible names no beaches; its GIS coast is limestone platform (relief ~0.27) or orogen quartzite, schist, marble (0.4-0.9), so relief stands in. Coast sand 5712 to 4819 squares; high coasts meet the shoal with the grass's water bank |
| 2026-12-09 | G4 | 0 | Decor `gap` (tiler `scatter`): a piece is dropped within `gap` art px of one an earlier square (W, NW, N, NE) or this one placed; pure (neighbours recomputed). Set on flowers 32, tall grass 40, reed beds 36, jungle ferns 40. Fewer stacked clumps (`shots/g4/*-ab.png`). Road and door clearance already held: decor needs all eight neighbours its own ground, roads rank above |
| 2026-12-09 | G6 | 0 | Checked (`shots/g6`): the dual grid's drawn boundaries lie on square edges, so a shallows square is drawn across itself; a figure in the band stands in it, feet on the deep water's edge. No fix |
| 2026-12-09 | G5 | 0 | `terrain.buffers` (worldgen, before the shoals): `{of: badlands, set: dry, from: [ground, woods]}` 901 squares, `{of: salt, set: sand, from: [ground, woods, dry]}` 345: each ground's sheet now meets its own lower ground. Limestone none: it has sheets over grass, savanna and floor (A2). Shots `shots/g5/*-ab.png`. Tests 409/409 |
| 2026-12-09 | G7 | 0 | Dirt lanes: a street's `ground` in `cities.yaml` (citygen; not over a paved street it crosses); `⊶` Dirt lane (rules.yaml, tile `lane`, C2's sheet). Laid on the back lanes of Isdi (36), Zhomelonga (36), Iitanii's Lower Ring (38). Shots `shots/g7`. Not done: 1-square setbacks (C3 found no room between Isdi's rows; doors open on the street by design) and automatic prop clusters at crossings (towns' own `props` already set them, C4) |
| 2026-12-09 | G3 | 0 | `terrain.spits` (worldgen, after the shoals): land one wide between two waters on an axis becomes wadeable water (shoal by the sea, stream shallows elsewhere), twice: 513 squares. `needles.js` read the wet grounds from `foam.on` (off since B3) and counted no land faults; now a fixed list. Land needles 480 to 125 (left: stamps, roads, marsh between swamp pools). Cliff needles (275 `wall`) are mountain rock one wide round ledge tiers: drawn as plateau rims, no artefacts (`shots/g3`): kept. The straight one-square reed rows are Eyenome's Reed Wall stamp (bz_5_10, the bible), not the band rule: kept. Tests 409/409 |
| 2026-12-09 | A1, B6 | 0 | Closed. A1 limestone/floor: three tries rejected (A1, A2 log), the old sheet (mild rim) stays; no more spend. B6 was done 2026-12-08 (Log), State not set |
| 2026-12-09 | C8 | 32 | Doors: `create_map_object` closed plank door (64x96) and double door (128x96), `assets/wip/cities/doors/`; `buildings.py` fits one to each doorway's opening (all kit towns). Emagrip: re-rolls `emagrip/house3` (olive walls, orange check roof) and `civic3` (tan brick walls) both missed white; kept white `-g` walls, roofs from civic3's terracotta (kit `roof:` key, `cities.yaml`). Iitanii: `iitanii/civic2` warm honey stone and red brick, red tile; the town wall and civic buildings lose the lavender. Shots `shots/c7` |
| 2026-12-11 | PLAN 6.3 | 0 | Verges: tiler decor `seam: true` (`depth` art px either way of the join): pieces only on a square whose side meets its `over` ground, laid along that side. `pave-granite`, `lane`: grass tufts (density 6) and stones (0.6). Grass shade patches tried: not seen, dropped. Isdi lawns: `,` already the root grass, nothing to do. Shots `shots/v63/ab-*.png` (top before) |
| 2026-12-11 | PLAN 6.4 | 0 | Verges on every kit town's paving: brick, limestone, saurian (over grass) tufts and stones; sandstone (over sand), basalt (over path) stones only. Where paving meets other ground than its `over` (Sozhozengo's dirt) nothing is laid. `repave.py` not run (C6 re-rolls stand). Shots `shots/v64/ab-{a,b,zoom}.png` (left C7, right now) |
| 2026-12-12 | Playtest bugs | 0 | Free. Section above: worldgen inlets, ponds, bogs, straight bridges, block mountain tiers, river wander; sea tint over moving water; soft dark; crypt temple and exits; building foot and eave shade, facade variants. Validate clean |
| 2026-12-12 | Doors | 0 | The user: house doors half a figure wide. The kits' single doorway is 28 px (door art 60 squeezed in); `buildings.py` widens it to 46 (figure ~44) with a dark jamb. Doubles (92) kept. All kit towns rebuilt |
| 2026-12-12 | Windows | 0 | The user: windows black slits, one on the front. `buildings.py`: glazed casements (frame, four panes, lintel, sill) on every kit but arches (kept) and doorless 2-wide towers (slits); Barjiy `none` kits now get them. A window each side of the door under 4 wide; 2-in-3 rule kept at 4+. Variant 1, 3 shutters, 2 flower boxes |
| 2026-12-15 | E1-E3 | 60 | Archive; synopsis tools; jungle floor (50, 1 of 2 kept), sand recolour (free), 10 objects (10, 9 kept). Lessons: style image from an EQ texture carries its look (roots, litter) but darkens: lift after; a recolour's darkest EQ shades flatten ripples: map to the zone's lighter half. Shots `shots/eq6`. Tests 443/443 |
| 2026-12-15 | E7, E8 | 6 | Grass, road, hill, slate recoloured to Karana, Rathe, Highpass ramps (free; `eqramp.py`, `relift --keep`); 6 objects, all kept, muted. Views `grass`, `grass2`, `mtn`-`mtn3`, `crag`, `hills` added; before `shots/eqm0`, after `eqm5`. Old-vs-new sheet sent to the user. Tests 443/443 |
| 2026-12-15 | F1-F3 | 0 | Groves, walk-through plants, jitter; rims stripped, cliffs always cut; building grade. Fixed: slate, slatesea, hill sheets had lost the grass recolour (restored from git to redo their own). Shots `eqt1`, `eqc1`, `eqb2`. Tests 443/443 |
| 2026-12-15 | F4 | 9 | Mountain sprites (9, 5 kept: rejects had baked ground diamonds, purple steps). Massif layer, scree ground, block rule off for `#`. Shots `eqmt4`; `shots/eq-structure.png` sent. |
| 2026-12-15 | F4 tiers | 75 | Foot, slope (2 tries: first came out flagstones), snow sets; boulder fill; toppers thinned. Shots `eqmt9`, `shots/eq-mountains.png` |
