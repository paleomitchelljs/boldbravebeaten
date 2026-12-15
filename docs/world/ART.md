# Overworld art (phase 2)

2026-11-29, list final (2.1). Generations: pro set 25, kit ≈10, 256-px object 10. Budget 745 (2.2). Existing:
`assets/wip/w1/README.md` (sheets in `assets/wip/w1/sheets/`); gaps: `assets/world/w1-gaps.md`; old list:
`archive/docs/world/ART-WANTED-OLD.md`. Priority: A = Isdi ring (walked first), B = other start rings, C = rest.

## Ground (classes: `OVERWORLD.md` §5)
| # | Need | For | Existing | Est. | Pri |
|---|---|---|---|---|---|
| 1 | Sea set wired (hue shift) | coasts | `sea.png` | 0 | A |
| 2 | Thorn: thornscrub ground | Barjiy, High Road south | `savanna` + `thornbush` prop | 25 | A |
| 3 | Snow ground + snow cliff | Southern Range above the Frost Line | `gsummit` | 50 | A |
| 4 | Frost-killed forest props | Frost Line | `dead_tree` | 10 | A |
| 5 | Ice over water | lakes in the Frost Line | `streamlake` | 25 | C |
| 6 | Cenote/sinkhole rim (shared) | Hegemony, Goblin Wastes, Numbagagu | pool `≋` | 25 | B |
| 7 | Salt ground | salted fields, Naarar mouth | `dune` recoloured | 0 (25 if the recolour fails) | B |
| 8 | Dune ridges, 2-3 variants | Free Cities, South Coast | `dune`, `jdune` | 25 | C |
| 9 | Green glass | Ibrati tomb stamp | — | 25 | B |
| 10 | Coastal marsh | Siege Belt | `marsh`, `swamplake` | 0 | B |
| 11 | Joins (2026-11-29: `tools/joins.js` finds 0 wrong corners in w1, again after 3.1): hill-savanna, path-savanna, crag-hill, crag-floor, marsh-sand, floor-water, sand-savanna | everywhere | — | 175 (25 each) | A: hill-savanna, path-savanna, crag-hill; rest C |

## Settlements (tiers: `OVERWORLD.md` §3)
| # | Need | Existing | Est. | Pri |
|---|---|---|---|---|
| 12 | City wall set + gate | orc fort wall (stand-in) | 25 | A |
| 13 | Culture kits for menu towns, villages: human, froglok (pile/reed), sarnak | lizard: `art/towns/zhomelonga/` | 90 (30 each) | A human; B froglok; C sarnak |
| 14 | Village props per culture (green, well, inn sign, stalls) | some (`roadinn`, `stall`, `signpost`) | 60 (15 each) | A human; B lizard, froglok; C sarnak |
| 15 | Menu-town gate object per culture | — | 40 (10 each) | A human; B lizard, froglok; C sarnak |
| 16 | ~~City seen from outside~~ Dropped (the user, 2026-11-29): no city pictures; cities are clusters of buildings. 90 spent in error, props removed | — | 0 | — |
| 17 | City wall per city, at least per state (ruled 2026-11-29). Tall set over the city's ground, like `citywall` | Barjiy granite (`citywall`, Isdi) | 25 each | see below |
| 18 | Tile pass 2 (the user, 2026-11-30: spend to 7000 used): dungeon and region sets, kits, prop packs, joins. List and log: `assets/wip/pass2/README.md` | — | 25 a set, 10 a kit or pack | — |

Walls (bible "Architecture and look"):

| City | State | Wall | Pri |
|---|---|---|---|
| Isdi | Barjiy | grey granite, done | — |
| Zhomelonga | Hegemony | grey limestone, cut square, inscription bands | A |
| Iitanii | plain (human) | ring walls: dark red brick below, pale limestone above | A |
| Sozhozengo | Hegemony vassal | lime stucco arcades over canals; wall unsure (check bible) | B |
| Edhavab | Free Cities | sloped black basalt, carved lizard faces, flaking plaster | B |
| Insoma | Siege Belt froglok | bundled reed on stilts, copper | B |
| Muulautlu | sarnak | the Long Shield: sandstone and lime, glyph-carved | B |
| Ixiumu | Ixiu froglok | black basalt, each stone's castle sign, copper domes | B |
| Moelra | Emagrip | the Clean Wall: white bastioned star | B |
| Numbagagu | Hegemony | none ("no great wall"): stamp without `@` | — |
| Sharjavar | High Road | timber stockade, two toll gates (inside dungeon 1) | C |

Bought 2026-11-30: 7 (Sozhozengo takes Zhomelonga's; Sharjavar C left), 175, `assets/wip/w1/README.md` "City walls".
8 to buy (Sharjavar 9): 200-225. Menu towns with walls take their state's.

Walked-city kits (≈30 each, 10 cities) belong to 3.4, not this budget.

## Dungeon doors (≈10 each)
| Door | Pri | Est. |
|---|---|---|
| Gnoll burrows (High Road A) | A | 10 |
| Ice fortress snout | A | 10 |
| Labyrinth mouth (Tithe Stair) | B | 10 |
| Ingouma's crown in water | B | 10 |
| Ritromgago's hill shrine | B | 10 |
| Ihizingo's trench rings | B | 10 |
| Inggomi's burned quarter | B | 10 |
| Salt caves mouth | B | 10 |
| Library roofs in sand (Ngoumigami) | C | 10 |
| Shegambea's walls in rain | C | 10 |
| Omomi ruin | C | 10 |
| Exist: orc camp, temple pyramid, Exeomo caldera, sarnak fort (Chejeumu) | — | 0 |

## Figures (the user makes; never generated)
- Kawe, vampire elf, Black Moon mistress (D8).

## Total
| Pri | Est. |
|---|---|
| A | 25 + 50 + 10 + 75 + 25 + 30 + 15 + 10 + 20 = 260 |
| B | 25 + 0 + 25 + 0 + 30 + 30 + 20 + 60 + 60 = 250 |
| C | 25 + 25 + 100 + 30 + 15 + 10 + 30 = 235 |
| All | 745 |

Budget: all, ≤ 745 (the user, 2026-11-29). Spend A, then B, then C. Balance 7217 (2026-11-29, after 2.4 A, B); stop 6918.

Done 2026-11-29: 2, 3, 4, 5 (A, B ground); 12 (wall); 13 human (3 kits), froglok (2); 14 human, lizard, froglok;
15 human, lizard, froglok. Then: 6 (cenote retry, good), 13-15 sarnak, 16 (nine cities: wasted, dropped), every door (+ Namba).
Done 2026-11-30: jetty (`fr_barge`); kits for Iitanii, Moelra, Edhavab (`cities/README.md`). 17 walls: 7 bought (see above).
Log: `assets/wip/w1/README.md`. Balance 6892. Not bought: 11 joins (175; recheck after 3.1).

## Town art pass (critique of 2026-12-07, Isdi)
Done free (code and pixel edits, no spend):
| Fault | Fix | Where |
|---|---|---|
| Floor: hard bevel, grid, one tile | running-bond setts, soft bevel, tone per stone, cracks | `tools/repave.py` on `pave-granite` |
| No shadows, no AO | one sun (NE): building/wall pieces cast a SW band plus a dark base line; tall free props a foot pool | `mapview.js` `prop()` |
| Trees person-sized | `propScale` per tileset (trees ×1.25-1.5) | `tilesets.yaml` w1 |
| Two signs on a double door | one sign, on the west square | `mapview.js` layer 5 |
| Party stacked, clipping | followers take open squares behind/beside the leader | `explore.js` `scene()` |
| Sterile street | barrels, crates, cart, trough, firewood, hay, milestone at the gate | `cities.yaml` isdi props |
| Hero art on guards | generic kinds; `hero:` rule in validate | `docs/guide/SPRITES.md` |

Still open, in order (each: try free first, then PixelLab within a user budget; the world-finish cap is spent to 1791):
1. **Walls read as grates.** The Barjiy kit's face is a repeated slit-window motif. Free: `buildings.py` paints
   staggered ashlar over the kit's wall face (stone per course, offset half a stone each row), windows by style only
   at 2 per 3 squares. Paid: re-roll the kit (`create_building_kit`, "rough granite ashlar, staggered courses, small
   deep windows"), ≈ 20.
2. **Roofs shaded as cylinders; no eaves.** Free: in `buildings.py`, flat shingle rows with a light ridge and a
   dark eave line one course past the wall (overhang), a 2-4 px drop shadow onto the wall face. Paid: roof pieces of
   a new kit.
3. **Hard 90° grass-road edges.** The wang sets cut square. Free: scatter tufts and stones along the seam (a
   `decor` layer on `pave-granite`, as the grasses have; done 2026-12-11, `seam` decor). Paid: re-roll `pave-granite` with a curb/verge transition, ≈ 25.
4. **Grass flat.** w1 grass has shade patches and tufts; Isdi's lawns are `,` paint. Use the layered grass there (done: `,` is the root grass).
5. **Ground variants.** `repave.py` gives each stone its own tone but one tile per corner case; 3-4 variants per
   wang case need the sheet's `variants` (as `pave-*` in tilesets): add when a set is re-rolled.
6. **Scale.** Figures 1.3 squares vs walls 2: right for a top-down kit. Not changing figure scale.
7. **Other towns.** Run 1-3 for each kit town (Iitanii, Edhavab, Moelra, Zhomelonga, Ixiumu); `repave.py` for
   each paving set; check signs and props per town with `tools/shot.sh`.

## Art pass (2026-12-07; the user: draft and start the clearly right parts; ≤ 1000 credits on re-rolls)
Method: ten fixed views (`assets/wip/artpass/spots.txt`), shot per round (`tools/artshots.sh <round>`), compared side by
side (`tools/artsheet.py out.png before r1 ...`). Pilot re-rolls in the views; roll out after the yield is known.

| Step | What | State |
|---|---|---|
| Grade | (superseded; not a target for new work) `tools/earthgrade.py`: one colour function over every w1 ground sheet and the vegetation prop sheets; greens to darker olive, yellows to ochre, saturated colours down. Originals in `assets/wip/artpass/orig/`; `--undo` | r2 kept |
| Light | calendar parts' `tint` (dawn, day, dusk, night) as one multiply over the whole map; slate fog; warm torch glow when dim | done |
| Patches | worldgen: a band patch under `terrain.minPatch` (8) squares goes back (not beside a cliff block) | done, 3765 squares |
| gcliff | re-roll (gcliff2), style image of the graded game: brown-grey slabs, broad strata. Wired for crag, cledge, csummit, wall | kept |
| dunes | re-roll 1 (dirt-and-tree style image): umber mud, rejected. Re-roll 2 (dunes3, desert style image): muted ochre, soft ripples | kept |
| Barjiy kits | house2 (granite ashlar, slate) and civic2 (pale ashlar, scalloped cobalt tile); `windows: none` | kept |

Lessons: `style_image_url` (pro) sets the hue: the image must hold the target material. A new sheet: fetch
(`assets/wip/w1/fetch.sh`); a sheet replacing a `plain/` one: `tools/plainswap.py` from the old sheet, then `cutsheet.py`
(w1sheet's `w1-grounds.json` grass is stale: square seams); any other: `tools/w1sheet.py raw out`. Copy
out and its -cut into `orig/` under their flattened names, add both to `ground-sheets.txt`, run `earthgrade.py`.
Yield: 4 of 5 re-rolls kept (95 credits). Before/now: `assets/wip/artpass/before-now.jpg`.

Next (roll-out): the other kit towns' walls if they read as grates; lake reed band; cenote limestone; a re-shoot at dusk and night for the tint.

## Ground overhaul (the user, 2026-12-07: "the current world tiling needs an overhaul")
Continued in `ART-IMPROVEMENT.md` (2026-12-08): it replaces wave 3, the phase 2 tail and town items 1-5, 7.

The pilot patched sets; the fault is the family: each set has its own texture scale, outline weight, edge style and
palette, and borders step in staircases. The overhaul re-makes the w1 ground chain as one family: every set from the
same style image (`assets/wip/artpass/style-family.png`: figures, gcliff2, the new Barjiy kit), the same parameters
(pro, 64, high top-down, `boundary_amplitude` 0.15, `raggedness` 0.3, `roundness` 1), chained from new bases.

| Phase | Sets | Credits (×1.25 yield) |
|---|---|---|
| 0 Root: lake water → grass, two style variants; the user picks | 2 | 50 |
| 1 Core: the 25 terrains on ~97% of squares (grass, sea, floor, savanna, tallgrass, water, marsh, hill, heath, jungle, sand, flowers, badlands, moss, jhill, mesa, fort, ledge, snow, salt, cenote, limestone, dunes, swampwater, tundra) | ~30 sheets | ~875 (with phase 0, the 1000) |
| 2 Tail (after the 2026-12-24 refill): the rest of the 71 sheets, paving, city walls | ~45 | ~1400 |

Views: the ten plus six many-ground views (`mix-*` in `spots.txt`), shot `now` before the overhaul.
Order in phase 1: by chain (a set's bases must exist), then area. Old sheets stay until a whole chain is replaced
(a half-replaced chain seams).

### Phase 1 state (2026-12-08; merged to main 243a13c3)
| Set | Tries | Kept |
|---|---|---|
| root grass/water (B) | 2 | yes |
| sea, sand, swampwater over water | 3 | all |
| savanna, hill over grass | 2 | both |
| snow, heath over grass | 4 | try 2 |
| flowers over grass | 2 | no: draws a ditch, no flowers; old sheet stays |
| grass over floor, shallows | 3 | floor try 1, shallows try 2 |
| moss, jhill, limestone over floor | 4 | moss (weak: near grass), jhill, limestone try 2 |
| salt, dunes over sand | 3 | salt, dunes try 2 |
| tundra over snow, marsh over swampwater | 2 | both |
| tallgrass, badlands over savanna | 4 | badlands try 2; tallgrass no (green both times) |

820 of the 1000 spent (root and phase 1: 29 tries, 18 kept: yield 1.6). Remaining 180.

Pipeline: `assets/wip/overhaul/style.py NAME OLD X Y COLOUR` (style image: `family.png` + a flat swatch) → PixelLab
pro chained to `assets/wip/overhaul/bases.txt` → `fetch.sh` → `tools/ovsheet.py SHEET OUT [--tile=upper|lower]`
(`art/worldtiles/w1/ov/`, PixelLab order, cut, fill tile) → `data/tilesets.yaml`.
`tools/reground.py OLD_TILE NEW_TILE sheets…`: every old sheet's fill pixels swapped to the new fill (exact match;
`--near=30` for glass, peat, dunes3). Run on all old sheets over grass, floor, marsh, sand, savanna, snow: removes the
seams free. Don't re-run `earthgrade.py` on the branch: it restores from `orig/`.

Lessons:
- Swatch: flat colour. A textured swatch copies the old texture (snow diamonds, lumpy heath).
- Large repeated features (crack plates, slabs, dune crests) snap to the 64 grid and repeat. Not a size rule
  (dropped 2026-12-15): large forms are fine when they don't tile on the grid.
- Near-same grounds (flowers, tallgrass on grass/savanna) come out as the base: make them decor, not sets.

Open: cenote rim tops still old limestone (ring); reed band (grass over river), grass/sand dune, grass/bog, grass/moss,
floor/marsh, floor/sand transitions old (fills match). Wave 3 with the 180: cenote, mesa (lift), floor/marsh,
grass/river. Comparison: `assets/wip/artpass/overhaul-ov3.jpg` (before | now | ov3).

## Renderer (tiler) items
From the Gemini plan (2026-12-07, critiqued in session; its text not kept) and the overhaul.

| Item | State |
|---|---|
| Hour tint: one multiply over the whole map; slate fog; warm torch glow | done (art pass) |
| Band patch minimum (`terrain.minPatch`) | done (art pass) |
| Brush and clover as `decor` scatter, not wang terrain | open (flowers, tallgrass; the overhaul could not make them sets) |
| Alpha extraction for cut sheets | exists: `tools/cutsheet.py` |
| `flip` (h, hv): plain inside corners mirrored by position, only beside plain corners on that axis (no seam against edge tiles); also plain non-wang squares clear of other ground | done 2026-12-08: h on grass, floor, marsh, moss, savanna, heath, tundra, badlands, hill, jhill. Not snow, sand, dunes, sea, salt, limestone: grained textures mirror to chevrons. hv makes X marks where tufts meet. Gain small; `shots/flip`, `overhaul-flip.jpg` |
| Third ground at a corner: which sheet wins (`pickSheet`) | open: check busy views for corners drawing the wrong pair |
| Wet cliff base, foam where cliffs meet water | open: needs an overlay strip (art) |
| Cliff elevation pass (east/west embankments) | open question (2026-12-15; `ART-IMPROVEMENT.md` Standards) |
