# W1 overworld checks (2026-11-30, PLAN 3.8)

Base 1f47b438. No layout changed; no data fixes.

## Tools
| Tool | Result |
|---|---|
| validate.js | consistent |
| joins.js | 99 places, 0 wrong corners |
| diagonals.js | 99 places, 0 |
| walls.js | 99 places, 0 broken corners |
| squarewalls.js | fixer (needs a place arg), not run |
| pace.js | dungeon interiors only; not for the open world (below: own BFS) |

## Pace (BFS on foot over open places, 10 s a step, no fights)
| From | Nearest dungeon door | Steps | Time |
|---|---|---|---|
| Isdi | bz_8_9, door at bz_8_8 63,40 | 31 | 5 min |
| Zhomelonga | bz_1_7, door at bz_2_7 21,0 | 6 | 1 min |
| Iitanii | bz_5_3, door at bz_5_2 63,27 | 6 | 1 min |

| Between | Steps | Time |
|---|---|---|
| Isdi - Zhomelonga | 535 | 1.5 h |
| Isdi - Iitanii | 602 | 1.7 h |
| Zhomelonga - Iitanii | 519 | 1.4 h |

Zhomelonga and Iitanii: a dungeon door within 6 steps of the start (not a day's walk).

## Reachability
207450 squares reachable from each start (same set); 158 doors (stairs, `enter`) on open places.
- Unreachable: bz_1_7 36,44 (`enter` master_forge). Second square of a 2-wide door; cauldron at 36,45 blocks it. Door at 35,44 works. Source: `assets/world/cities.yaml` zhomelonga (workshop at [36,21], vat at [38,22]); left.
- All town `at` squares reachable. Barge landings bz_2_7 11,9 and bz_2_8 10,50 reachable.

## Standing groups (47, `--n 12`, 2 and 3 heroes)
Levels 1-4 only: none at level >= 5, so no "too soft" by the rule. Win at 2 heroes < 50%:

| Place | Lvl | Foes | 2 heroes | 3 heroes |
|---|---|---|---|---|
| bz_4_8 | 3 | gorgeHound x2 | 0% (1.3 dead) | 17% (1.9) |
| bz_8_6 | 2 | koboldBand | 33% (0.4) | 42% (1.1) |
| bz_9_4 | 4 | alligator x2 | 33% (0.8) | 75% (0.7) |
| bz_5_8, bz_5_9, bz_7_6 | 3 | koboldBand | 42% | 50% |

Rest: 50-100% at 2 heroes, 92-100% at 3, mostly 0-0.6 dead (bz_4_5, 6_5/stand2, 7_3, 7_5 at 50%).
Pattern: koboldBand fixed at every place regardless of level (L2 worst). Proposal (not applied): stands scale
group size with place level (or koboldBand split into a small band for L1-2). gorgeHound pair 0% is a tier outlier
(monster tuning, not touched).

## Screenshots (1280x900; `scratchpad/shots/38-*.png`)
| Shot | Place | Notes |
|---|---|---|
| start | bz_5_2 57,27 | Iitanii: clean; tile edges fine |
| road | bz_8_8 48,37 | Isdi gate in wall, road, clean |
| zhomgate | bz_2_7 19,8 | wall and road; cyan dotted fringe on grass/road edge (path tile edge shows water blue) |
| servicedoor | bz_1_7 35,45 | Master Forge: stall sprites over door; second dark opening is the blocked square; fine otherwise |
| temple | bz_6_5 2,12 | arch gate, pyramid, road stub; clean |
| snow | bz_7_7 20,20 | ice, cliffs, grass patch with a lighter square blotch at its edge; minor |
| cenote | bz_3_6 38,18 | square pool in a stone floor, clean |
| dunes | bz_8_6 60,46 | picked square showed sand and grass, not dune ridges (wrong spot, not a fault) |
| ferry | bz_2_7 12,9 | jetty sprite tiny; same cyan fringe on the road edge |

Faults left: the cyan fringe on the Zhomelonga-region road/grass edge (bz_2_7; tileset `also` join), the blocked
second door square at bz_1_7 36,44.

## 3.10f (2026-11-30, base 2a593772)
| Tool | Result |
|---|---|
| validate.js | consistent |
| joins.js, diagonals.js, walls.js | 0 everywhere |
| pace.js | 4954 steps to see all; 13.8 h |
| node --test | 409 pass |

| Shot | Place | Notes |
|---|---|---|
| cenote | bz_3_6 38,23 | limestone top joins floor; no face or water line outside |
| sinkhole | bz_4_5 8,36 | limestone ring on badlands/savanna, clean |
| pond | bz_4_10 22,34 | reed beds' teal ring gone (peeled); heath on water keeps a green halo |
| gate | bz_2_7 19,8 | cyan line gone; grass laps the trail |
| paving | bz_1_6 44,26 | jade v grass clean |
| sea | bz_8_7 40,58 | deep sea over teal shallows; reads as sea |
| rock in sea | bz_1_5 12,47 | granite faces drop into water bare (open: foot art) |
| regions | bz_2_6, bz_5_6, bz_7_1, bz_7_7 | jungle town, grassland sinkhole, savanna, snow cliffs: clean |

Preview v12 republished. Faults left: liquid rims at walls; the blocked door square at bz_1_7 36,44.
