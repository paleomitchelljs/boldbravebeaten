# Art plan (audit and consolidated plan, 2026-12-22)

The user, 2026-12-22: audit the world art, the tiling programs and process, and art quality overall; treat the
established rules as suggestions; one consolidated plan. Supersedes the open items of `ART-REVISION.md` and
`ART-IMPROVEMENT.md` (kept as history and logs); `ZONES.md` keeps its mapping. Figures: the pre-December aggregate is
the reference (the user, 2026-12-22), not any single old sprite (Tevax is an outlier).

**Session use:** the first open item in §5; set its State; Log line.

## 1. World art: findings
Evidence: `assets/wip/artpass/shots/rp6/mix-ash.png`, `eqb1/isdi-in.png`, `assets/wip/levels/big-7_8.png`,
`pass-ledge.png`; census scripts (2026-12-22) over `art/worldtiles/w1/` and `data/tilesets.yaml`.

| # | Fault | Measure | Cause |
|---|---|---|---|
| A1 | Green lips round non-grass patches (lava rock on ash, dread dirt, ash, roads off grass) | 37 of 153 w1 cut sheets have a grass fringe: green share at the edge (6 px) at least 0.2 above the inside. Worst: lavarock 0.79 v 0.01, dreaddirt 0.77, charred 0.79, ash 0.63, savanna 0.64, cobble 0.73, lane 0.62, west-road 0.47, snow 0.22; all 9 city walls ~0.87 | Cut sheets are cut by mask from "X over grass" sets: the transition pixels (grass blades, rim) stay. The tiler uses the cut sheet wherever the neighbour is not the sheet's `over`, so the grass fringe lands on ash, dirt, sand. `ART-REVISION` fault 1 blamed "the nearest sheet's lower ground"; it is mostly this |
| A2 | Pair sheets can't keep up | 82 wang grounds + 15 `also` = 97 pair sheets for ~60 grounds (32 over grass); 46% of open-world edges have no sheet for their pair (`ART-REVISION`) | One 16-tile sheet per pair: art grows with the square of the ground count. G1-G3 (~425 gen) buys 17 more pairs and leaves the tail |
| A3 | Square-stepped patch outlines | Patches read as blobs of whole squares at any wide view (big-7_8) | Noise thresholded per square; dual-grid corners with near-straight edges (most sets made at `boundary_amplitude` 0); no smoothing after cuts |
| A4 | Raised stumps | 9 one- or two-square raised blocks with cliff faces in big-7_8 alone | Tiers on 2x2 blocks with no minimum top size |
| A5 | Rock reads as paving | Crag, bedrock and tier tops are polygon flagstones (P14; pass-ledge) | The plateau/rock fills; rockfill only on the foot |
| A6 | Carpet fields | Ash, lava rock: one high-contrast fine texture to the view edge; 3-4 variants a ground | No large-scale variation: every square the same mean value and hue |
| A7 | Sticker patches | A light or dark line round most patches (big-7_8) | Baked rims (A1) plus PixelLab's outline mode on ground sets |
| A8 | Props mixed and scaled | 422 props from 25+ sheets of 10+ packs and passes; 31 props drawn at `propScale` 1.1-1.5 with smoothing off (uneven doubled pixels); trees spread one a square, 3-4 kinds a view; a few saturated outliers (purple blossom trees) | Props added per pass; upscaling to fix small early trees |
| A9 | Small village houses | 113-150 px; a hero 1.4 squares tall (`ART-REVISION` fault 9) | Early front-view props at 1:1 |
| A10 | Flat towns | One roof plane, one brick plane, small window rects (Isdi) (`ART-REVISION` fault 10) | `tools/buildings.py` tiles kit planes over a footprint |
| A11 | Walls a brick band | 2-square band, no towers or gatehouses | `wall_*` sheets laid as a run |
| A12 | No shared palette | Each ground's colours set by up to seven passes (grade, earthgrade, relift, rehue, rimfix, degreen, bldgrade) | Colour fixed after generation, per symptom |

Holding up: figure pixel scale matches the ground (1:1, 64 px squares); one light; cliff faces (granite tiers) read as
rock; lamps, doors, street props; the water animation and sea tint.

## 2. Figures: findings
Census of `art/characters/pixellab/*/metadata.json` and each south rotation (64-px mannequins):

| Group | n | View | Figure height | Colours | Dark-outline share | Look |
|---|---|---|---|---|---|---|
| Oct to mid-Nov | 33 | high top-down | 57 | 34 | 0.41 | Stocky, head ~1/4 of height, heavy dark outline, saturated, top of head shown |
| Late Nov (Aela, Kaladin, Dovahkiin, Thief, ...) | 8 | high top-down | 57 | 87 | 0.41 | Same angle, much more detail: drifting |
| Dec 12 (townsfolk, Smith, Innkeeper, guards, Dragonborn x3, ...) | 20 | **low top-down** | 61.5 | 47 | 0.34 | Taller, head ~1/6, front-on camera, softer outline, muted: another style |
| Outliers (Tevax, Warrior_Woman, Farmer, Old_Man; Bear) | 5 | low top-down | mixed | | | Oct, before the style settled |

Reference = the 33 Oct to mid-Nov figures as a group: high top-down, 64 canvas, figure ~57 px, ~35 colours, heavy
outline. Mismatched: all 20 December figures (angle, proportion); the late-Nov 8 (detail) are a lesser case.

## 3. Pipeline: findings
| # | Fault | Detail |
|---|---|---|
| P1 | Not reproducible | 14 tools rewrite committed sheets in place (grade, earthgrade, plaingrounds, plainswap, reground, rehue, relift, rimfix, rimstrip, cutclean, degreen, bldgrade, repave, rockfill), run by hand in an order kept only in Logs (F9: nothing rebuilds the committed sheets). A base change means replaying it all by hand. Raws are kept (245 in `assets/wip/w1/sheets/` with `.meta.json`), so a rebuild is possible |
| P2 | Tool per symptom | Each pass added a tool for the last pass's artefact (rimfix for baked rims, degreen for green rock, rehue for left-over hues). 32 Python art tools; four art plans (ART, ART-IMPROVEMENT, ART-REVISION, ZONES) |
| P3 | Colour after the fact | PixelLab's `palette` (every pixel one of a list) and `outline_mode: segmentation` (no rim) never used on ground sets |
| P4 | QA by eye | Fixed views and test shore; censuses one-off. A3's lesson (a test shore pass, a view fail) stands: metrics must run on views, not single sheets |
| P5 | Storage | `assets/wip` 902 MB (artpass shots 716 MB) in Dropbox beside a repo with evicted packs |

## 4. Rules: kept, changed, dropped
| Rule (source) | Call | Why |
|---|---|---|
| One light, upper left; no mirroring of baked shade (IMPROVEMENT) | Keep | |
| Clean cut edges for a set on another ground (IMPROVEMENT F) | Extend to every ground | A1: every cut sheet carries only its own ground; the lip is the upper ground's, so it reads over any neighbour |
| Chain a set to the ground it really meets (IMPROVEMENT) | Change: chain to the family's fill; pair sheets only for the top joins by edge count | A2: pairs grow with the square of the grounds |
| No temporary patches (REVISION D1) | Keep, with a definition: a fix that is the lasting render of a case is not a stopgap (X1, the user, 2026-12-23) | Ground-pure cut sheets are how any un-arted pair is drawn for good; pair art later replaces them where it is made |
| Tiling tests use whole sheet tiles (memory) | Keep for judging a sheet; derived sheets (cut, palette-mapped) and renderer masks judged in the views | |
| Near-same grounds as decor (IMPROVEMENT) | Keep as is; no ground cap (X5, the user, 2026-12-23) | The ground list stays; R1/R2 carry the pairs |
| Door ≥ tallest hero (REVISION D2) | Keep; measure on high top-down figures | |
| Village houses in the kit view (D2) | Keep the view; change the method: whole-building map objects for houses in villages and towns (X4, 2026-12-23), with exceptions: city walls stay modular pieces, reused and sized per city; a building that must stretch or repeat (a long hall, a row) may stay kit-built | A10: tiled kit planes stay flat; a map object is ~1 gen and painted whole (massing, eaves, light) |
| Facade height by storeys (C3) | Keep | |
| `propScale` upscales | Drop | A8: regenerate at size |
| Material words, not game names, in prompts | Keep | |
| EQ zones as references | Keep, through the master palette (B2) | |
| Figures | New figures only: high top-down, 64 canvas, ~57 px figure, ~35 colours, heavy outline; style from named references of the Oct to mid-Nov group that fit it (Beren, Spawnee, Jabiku, Venril, Xalgoz and the like), never outliers (Tevax, Warrior_Woman, Farmer, Old_Man). Existing figures are not remade without the user's call (X3, 2026-12-23) | §2 |
| Budget per phase, pilot first, check in | Keep | |

## 5. Plan
State: open, doing, done, dropped.

### B: pipeline first (free)
| # | Item | State |
|---|---|---|
| B1 | `tools/artbuild.py` + `assets/world/artbuild.yaml`: per sheet, its raw and its steps (the 14 tools become steps, not commands). Rebuild into a scratch dir; byte-compare with `art/worldtiles/w1/`; a sheet that can't be rebuilt gets its committed file frozen as its raw (listed) | done 2026-12-23: `tools/artbuild.js` (node; steps in Python), `assets/world/artbuild.yaml`: 54 cut sheets derived by `purecut`, 39 kept with the reason; uncut sheets are the frozen sources |
| B2 | Master palette: ramps per material (grass, earth, sand, rock, snow, ash, water, wood, foliage), ~64 colours, from the reference figures and the kept grounds. Last build step maps every ground sheet to it; every new generation passes `palette` | pilot 2026-12-23: `tools/palette.py` (k-means in Lab, 64 colours; ground 0.7, props 0.15, figures 0.15), `assets/world/palette.json`; mapped copy shot as round r5, not applied (X7) |
| B3 | `tools/artqa.js`: per open place and per view, sheetless pairs (REVISION T1), fringe census (§1 A1), grounds a view, patch shape (area, necks, straight runs), raised tops under the minimum, repeat score (64-px autocorrelation), figure/ground value contrast, prop scale. `validate.js` warns; errors once the phase that fixes each lands | done 2026-12-23 in part: `tools/artqa.js` (cut corners by pair, grounds a view, small patches, necks, stumps, fractional prop scales; ~2 min, so not in `validate.js`). Fringe census: `purecut`'s check. Repeat score, figure contrast: not built |
| B4 | Retire the in-place tools into B1 steps; prune `assets/wip/artpass/shots` to the kept rounds (P5) | open |

### R: ground render (free; pilot decides)
| # | Item | State |
|---|---|---|
| R1 | Ground-pure cut sheets: the 37 fringe sheets' transition pixels to the upper ground's own ramp or to alpha (rimstrip's method, all sheets), as a B1 step. Walls only where they stand off grass | done 2026-12-23: `tools/purecut.py` (flood, then peel: nearer the lower palette, far from every common upper colour, or a colour 4x more common along the cut than inside); fringe sheets 20 to 6 (woods, glass, limestone: green by nature). Sheets over moving water, cliffs, walls kept |
| R2 | Compositor pilot: each ground a seamless texture; boundaries from a world-space noise field at 2-px clusters (organic, any pair, not tied to squares); a per-ground fringe (grass tufts, sand dither, rock lip with shadow). Baked per 16x16-square chunk. Same views as R1 | pilot 2026-12-23: `src/ui/game/compose.js`, tileset key `compose` (off); per ground fringe is one lip shade for now; squares beside water, cliffs, walls and roads keep their sheets |
| R3 | Macro variation: a low-frequency value/hue field per ground (6-16 squares, ±5% value) over the ground layer | done 2026-12-23: `mapview.js` `macroVary`, w1 `macro: {scale: 9, amp: 0.07, octaves: 2, warm: 0.25}` (one field over all ground, not per ground) |
| R4 | Pilot shots (bz_8_9 spots, mix-ash, big-7_8, Isdi): before, R1, R1+R3, R2+R3. The user picks (X2). If R2: pair sheets retire, ground art becomes textures | done 2026-12-23: `assets/wip/artplan/` (rounds r0 r1 r3 r5 r2 r6), review page (HANDOFF link) |

### W: worldgen shape (free)
| # | Item | State |
|---|---|---|
| W1 | Ground merge (≤ 30 grounds) | dropped |
| W2 | `ART-REVISION` T3-T6 (sites on the fill, leftovers to the plan, patch smoothing, road by type); T2 tied to the art as ruled | T5 done 2026-12-23 (`plan.patch.keep, grow, passes`; patches under `minPatch` to the fill). T3, T6 wait on road art (D1); T4 open (hills by type change relief art: look first) |
| W3 | Tiers: tops under 4x4 squares become slope or ground; tier outlines rounded by noise at the block level | done in part 2026-12-23: knolls under `tiers.minTop` (4) blocks flattened before risers. Rounded outlines open |
| W4 | Props: Poisson spacing with clumps and glades; ≥ 5 kinds a zone, two sizes each; saturated outliers to the palette | open |

### G: ground art (paid; after R4)
| # | Item | Est. |
|---|---|---|
| G1 | If R2: textures for grounds that fail B3 (rock tops first: A5; then lava rock, dread dirt, ash): `create_tiles_pro` style mode, `palette`, segmentation, + 3 variants | ~10-15 grounds x 15 |
| G2 | If R1 only: pair sets for the top joins after W1-W2 (by edge count, over 300), chained to the fill, `boundary_amplitude` 0.2, `palette` | ~8-11 x 25 |

### F: figures (X3: no remakes without the user's call)
| # | Item | Est. |
|---|---|---|
| F1 | The 20 December figures: remake only on the user's call, per figure | per ledger |
| F2 | Late-Nov 8: as F1 | |
| F3 | `SPRITES.md`: the figure rule (§4) for all new figures | done |

### H: buildings and walls (paid)
| # | Item | Est. |
|---|---|---|
| H1 | Whole houses: `create_map_object` basic, kit view, 1:1, sizes from the door rule (REVISION V1), per culture (human, orc, froglok, saurian, sarnak, frontier timber): 4 houses, inn, hall, shop | ~42 |
| H2 | `buildings.py` becomes a placer: picks a house to fit each lot, footprint from the object (anchor + `none` squares), door square marked; villages and towns share it (REVISION V2, V5) | free |
| H3 | Yard clutter and street props per house type (REVISION V4, B5) | ~20 |
| H4 | Landmarks per walked city (REVISION B6) | ~40 |
| H5 | Roof fade near the party (REVISION B7) | done 2026-12-23: a party figure under a tall prop drawn after it is drawn again at 0.45 (`mapview.js` GHOST) |
| H6 | Walls: REVISION W1-W4 (towers, gatehouses, pieces per material): modular, one piece set per material, any length or plan (X4) | ~70 |
| H7 | Pilot: Isdi one street and inn square, one village; the user looks before rollout | free |

### P: props (paid)
| # | Item | Est. |
|---|---|---|
| P1 | The 31 upscaled props remade at size, `palette` | ~31 |
| P2 | Prop sheets pruned to a per-zone set; others retired | free |

## Budget (after the 2026-12-24 refill)
| Phase | Est. |
|---|---|
| B, R, W | 0 |
| G | ~150-275 (by R4) |
| F | none planned (X3) |
| H | ~170 |
| P | ~30 |
| Total | ~350-475, against ~820-920 in `ART-REVISION` (R1/R2 do the pair work free). Caps: Claude sets each phase's from its estimate, checks in at the pilot (X6) |

## 6. Rulings (the user, 2026-12-23)
| # | Question | Answer |
|---|---|---|
| X1 | Ground-pure cut sheets (R1) the lasting render of un-arted pairs, not a stopgap? | Yes |
| X2 | R4's pick: R1 (keep wang sheets) or R2 (compositor) | The user decides on the R4 shots |
| X3 | Remake the December figures? | No remakes without the user's call. New figures take style from the reference group (Beren, Spawnee, Jabiku, Venril, Xalgoz, others of that vintage that fit), not outliers |
| X4 | Whole-building objects (H1) for kit assembly? | Yes, with exceptions: city walls stay modular, reusable, sized per city |
| X5 | Ground cap ≤ 30 (W1)? | No |
| X6 | Phase caps for G, H, P | Set as needed (Claude, from the estimates; check in at each pilot) |
| X7 | (open) The master palette (B2): map the w1 sheets to it and pass it on new generations? | Look at round r5 |

## Log
| Date | Item | Spend | Result |
|---|---|---|---|
| 2026-12-22 | Audit and plan | 0 | Fringe census (37 of 153 cut sheets), figure census (20 December figures low top-down), pipeline review |
| 2026-12-23 | X1-X6 answered | 0 | W1 dropped; F1, F2 on the user's call; SPRITES.md figure rule |
| 2026-12-23 | Free work (overnight) | 0 | R1: fringe sheets 20 to 6. R3 on. W2 T5: patches under 8 squares 2,867 to 2,515, necks 4,520 to 4,311. W3: 33 knoll blocks flattened; stumps (artqa raised) 392 unchanged: terrace-edge fragments need their own rule. H5 on. Chunk cache sized to the view (was repainting every frame). Pilots R2, B2. Review page (HANDOFF). Tests 465/465 |
