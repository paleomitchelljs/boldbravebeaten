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
