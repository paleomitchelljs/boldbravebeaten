# Art plan

The one live plan for world art (merged 2026-12-27 from the 2026-12-22 audit, `ART-REVISION.md` and `ART-IMPROVEMENT.md`; both
deleted, read them with `git show 5ce87dcf:docs/world/<file>`). Old lists: `ART.md` (phase 2), `ZONES.md` (zone mapping, still used).
Figures: `docs/guide/SPRITES.md`. Commands: `docs/guide/TOOLS.md`.

**Session use:** first open item in §4; do it; look at the views; set its State; Log line (date, item, spend, result).

## 1. Rules
### The user's rulings
| Date | Rule |
|---|---|
| 2026-12-15 | Judge shape, spacing, repeats, edges and style match in the game's views, not colour alone. A change must show in a side-by-side |
| 2026-12-20 | No temporary patches: a fix lands whole, with the art it needs. The lasting render of a case is not a patch (2026-12-23) |
| 2026-12-23 | No cap on grounds. No figure remade without the user's call; new figures in the reference group's style (`SPRITES.md`) |
| 2026-12-23 | Whole-picture buildings; city walls stay modular pieces, one set a stone, any length |
| 2026-12-26 | Budget ≤ 2500 this cycle, stop at balance 7500; world art and tiling only, no character or NPC sprites |
| 2026-12-26 | Doors: an opening about 50 px wide and 76 high (a person is drawn about 50 x 80), grand arches to 85 at the crown; door and frame at most half the front |
| 2026-12-26 | Nothing stands in a doorway. What a place is shows beside its door (`doorSprites`), its foot about 20 px in front of the wall (`lift: -5`) |
| 2026-12-26 | At least 8 px of wall between a door's frame and any window |
| 2026-12-26 | Open ground, a square or more, round every building: never against a wall or another building. Two alike never side by side |
| 2026-12-26 | A building's shadow starts under its wall's foot, darkest there, as wide as the foot. The picture ends at the foot: no step, no painted shadow |
| 2026-12-26 | No picture cut through a chimney, eave or lintel. Look at each made picture whole, at 3x or more, before it goes in |

### Mountains (the user, 2026-12-15; target `assets/wip/artpass/target/mountains-terraces.png`, local)
| Piece | Rule |
|---|---|
| Slope | Unwalkable face. Several art options a material (height, steepness, colour), stackable |
| Ledge | Walkable band between two slopes, reached by stairs, a ramp or a pass. No drops, no ropes (2026-12-19). Caves later, as dungeon doors |
| Taper | Walkable lower down; toward the tip the ledges give out |
| Look | Terraces with built-stone faces, lip on top, talus at the foot; curved outlines; faces on the south side only |

### Standards
| Rule | Detail |
|---|---|
| Light | One light, upper left. No mirroring of baked shade |
| Edges | A set on another ground: transparent outside, no baked rim |
| Walkability | Unwalkable looks unwalkable; walkable looks walkable |
| Prompts | Material and tone words, not game names. Name the face colour and "no yellow rim" on cliffs |
| Swatch | Flat colour: a textured swatch copies its texture |
| Style image | Sets the hue: it must hold the target material. A kept cliff sheet beats a cropped reference |
| Near-same grounds | Flowers, tall grass, clover: decor, not sets |
| Size | Made at the size drawn: no `propScale` upscales |
| Large forms | Cracks, slabs, crests snap to the 64 grid and repeat: break them or keep them off the grid |

### QA (before a merge)
1. `node tools/validate.js`, `tools/seams.js` (0), `tools/walls.js` (0), `tools/artbuild.js --check` (0), `node --test`.
2. Views, before and after: `tools/artshots.sh` (cloud: `artshots-pw.js`), three at a time. Day, 18:30, 00:00 for anything lit.
3. A test shore passing is not enough: judge in the views.

## 2. State (2026-12-27)
Any two dry grounds meet cleanly (0 of 51,193 ground edges lack a sheet). Every ground has a cliff of its own rock. All nine plan towns,
the villages and the hamlets are whole-picture buildings with figure-size doors; walls of one stone. 1195 of 2500 spent.
Waits on the user's look: ISSUES P28.

| Fault (audit of 2026-12-22) | Now |
|---|---|
| A1 green lips, A2 pair sheets can't keep up, A7 sticker patches | Fixed: `clean` sheets; ground-pure cut sheets at water |
| A3 stepped patch outlines | Fixed for patches; tier outlines still square (W3) |
| A4 stumps | Knolls flattened; terrace-edge fragments open (W3) |
| A5 rock reads as paving | Fixed: broken-rock fill |
| A6 carpet fields | Variants, small things on 41 grounds, large-scale light and dark. The glacier top still repeats |
| A8 props mixed and scaled | Open (P1, P2, W4) |
| A9 small village houses, A10 flat towns, A11 brick-band walls | Fixed |
| A12 no shared palette | Open (B2) |

## 3. How it is made
| What | Made by | Id in code comments |
|---|---|---|
| A ground's edge on dry ground (`clean`) | `tools/cleanedge.py`, `assets/wip/rev/edges.json` | |
| Its edge at water (`cut`) | `tools/artbuild.js` (`assets/world/artbuild.yaml`), `tools/purecut.py` | B1, R1 |
| Cliffs, a rock a ground | `tools/terrace.py`; fringe off with `tools/cutrim.py` | |
| Sea, shoals, reeds | `tools/seatint.py --soft`: tints over one moving water | |
| Large-scale light and dark | `mapview.js` `macroVary`, tileset `macro` | R3 |
| Small things on the ground | `tools/decorsheet.py`, `assets/wip/rev/decor.json` | |
| Buildings, doors | `tools/housepic.py`, `tools/buildings.py`, `assets/world/cities.yaml` | |
| City walls, towers, gates, keeps | `tools/wallcut.py` (`wallset`) | |
| Villages | `makeTown` in `tools/worldgen.js`, `kits` in `w1-layout.yaml` | |
| Patches, sites on the fill, knolls | `tools/worldgen.js` (`plan.patch`, `tiers.minTop`) | W2, W3 |
| Party behind a roof or gate | `mapview.js` GHOST | H5 |
| PixelLab sets, with a stop | `tools/pxsets.js`, `assets/wip/rev/sets.json` | |
| Counts | `tools/seams.js`, `tools/artqa.js` | B3 |

New steps go in `artbuild` or the tools above. The in-place tools (grade, earthgrade, relift, rehue, rimfix, rimstrip, cutclean, degreen)
rewrite committed sheets by hand order: not for new work.

## 4. Open, in order
| # | Item | Est. |
|---|---|---|
| 1 | Ice doors into the new glacier face, at hero scale (ISSUES F-EQ4); the drain at the foot of a wall (F-EQ3) | 12 + 6 |
| 2 | Leftovers: Insoma's barge, toll house and pilgrims' inn as whole pictures, patches clear of roads (F22) | ~8 |
| 3 | Dungeon sets, one by one (F12); joins (F10) | as needed |
| 4 | Liquid against walls: a wall-foot piece a liquid (F11) | ~25 each |
| 5 | W3: terrace-edge fragments, tier outlines rounded | free |
| 6 | P1: the 31 upscaled props remade at size | ~31 |
| 7 | W4, P2: props spaced in clumps and glades, ≥ 5 kinds a zone, saturated outliers toned, a set a zone; Kurn wall unplaced | free |
| 8 | Walls: towers along a run, talus and weeds at the foot, a brazier on the walk | ~10 |
| 9 | Biome check against `ZONES.md`: peat, mangrove, bog; crust, obsidian; the glacier top's repeat | as needed |
| 10 | B4: retire the in-place tools; the 161 w1 sheets no tileset names; prune `assets/wip/artpass/shots` | free |

Waits on the user: X2, X7 (§5).

## 5. Decisions
| # | Question | Answer |
|---|---|---|
| X1 | Ground-pure cut sheets the lasting render, not a stopgap? | Yes (2026-12-23) |
| X2 | Blending renderer (`src/ui/game/compose.js`, off)? | Open. Rec: drop it; `clean` sheets do its job, and the pilot was shot on the old ground |
| X3, X4, X5 | Figures, whole buildings, ground cap | §1 |
| X6 | Phase caps | Claude sets each from its estimate, inside the 2500 |
| X7 | One master palette over the ground (`tools/palette.py`, B2)? | Open. The pilot (round r5) used the old sheets: re-shoot on the new ground before judging |

## Log
| Date | Item | Spend | Result |
|---|---|---|---|
| 2026-12-22 | Audit | 0 | Fringes on 37 of 153 cut sheets; 20 December figures off style; pipeline by hand order |
| 2026-12-23 | Local, overnight | 0 | Ground-pure cut sheets, `artbuild`, `artqa`, large-scale light and dark, knolls, roof fade, chunk cache; pilots `compose`, palette |
| 2026-12-26 | Cloud: ground and cliffs | 880 with the next | 41 clean sheets, 12 cliff sets, new fills, 104 small things; sheetless edges 51% to 1% |
| 2026-12-26 | Cloud: Isdi pilot, four notes from the user | 44 | Doors, markers, shadows, open ground |
| 2026-12-26 | Cloud: roll-out to eight towns; villages and hamlets | 271 | ~60 pictures, 7 wall stones; ten village kits from the towns' pictures |
| 2026-12-27 | Both lines merged | 0 | Patch shaping, ground edges: cloud's. The rest of both kept. 9 cut sheets rebuilt ground-pure. Fixed: the light-and-dark layer greyed the sea's tint. 24 views compared; tests 482/482 |
