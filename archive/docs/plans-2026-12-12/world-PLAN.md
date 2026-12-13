# World plan: W1 to the bible

Begun 2026-11-29. W1 only. Source: `notes/bible/` (brief §4 regions, §8 dungeons, §9 cities; `work/decisions.md`).
Cite the bible; don't copy its plot. Tick with commit. Leftovers to `HANDOFF.md`.

**The bible wins** (the user, 2026-11-29): all existing world content may be redrawn, renamed or dropped. Keep old
work only where it already fits. The land shifts to the bible and GIS, not the sites to the land (ruled 2026-11-29).
Saves: none kept; no migrations (ruled 2026-11-29).

## Phase 1. Overworld layout (`OVERWORLD.md`)
- [x] 1.1 Site register (§2). 2026-11-29.
- [x] 1.2 Rulings D1-D9 (§1). 2026-11-29.
- [x] 1.3 Settlement tiers (§3). 2026-11-29.
- [x] 1.4 Roads as `road:` links (§4). 2026-11-29.
- [x] 1.5 Terrain classes per region (§5). 2026-11-29.
- [x] 1.6 Levels from nearest starting city (§6). 2026-11-29.
- [x] 1.6a Rescale and simplify (§1a): slots 64, rivers ≥ 3, smoothing, site nudges. 2026-11-29: settings checked
  in a preview; applied to `w1-layout.yaml` with 3.1.
- [x] 1.7 Entrances table (§7). 2026-11-29.
- [x] 1.8 Followers' homes and conditions (§8). 2026-11-29.
- [x] 1.9 Keep slots (§9). 2026-11-29.
- [x] 1.10 Content audit -> `AUDIT.md`: every world item in `data/` (places, maps, towns, citizens, NPCs, quests,
  factions, encounters, monster names) v the bible: keep, rename, redraw or drop. 2026-11-29.
- [x] 1.11 `--preview`; republish https://claude.ai/artifact/PndLzWQm8YhdDx1c34ev1z. 2026-11-29 (v9, `tools/worldpage.js`).

## Phase 2. Overworld art (`ART.md`)
- [x] 2.1 Finish the list: item, existing set, estimate. 2026-11-29 (745; A 260).
- [x] 2.2 **Ruling** budget. Record in `docs/guide/PIXELLAB.md`. 2026-11-29: all, ≤ 745.
- [x] 2.3 Ground sets: wire into `w1` and region `chars`; regenerate; look. A sets done 2026-11-29 (thorn, snow,
  glacier, frost tree; wired as terrains, not laid until 3.2; joins: none missing in w1, recheck after 3.1). B, C:
  glass, ice, dunes wired; cenote retried and wired (`⊚`, 2026-11-29); salt a free recolour when laid. Laid 2026-11-30 (3.2); sea and salt recolours wired.
- [x] 2.4 Settlements: city wall set, building kits by culture, village props. 2026-11-29: wall wired as `fort`;
  kits Barjiy 3, froglok 2, sarnak 1; props and gates per culture (`hu_ fr_ lz_ sa_`); nine cities (`city_*`). Not laid.
- [x] 2.5 Dungeon doors as seen outside. 2026-11-29: 12 made; 5 picturing whole places removed (ruled). 7 left. Not laid.
- [x] 2.6 Log spend in `assets/wip/w1/README.md`. 2026-11-29: logged. Region screenshots moved to 3.8 (new art not laid
  until 3.2-3.4).

## Phase 3. Build the overworld
- [x] 3.1 `w1-layout.yaml`: sites per §2, §7; retire old ones. Add Nambawia (ruled 2026-11-29). Wall per city: a
  `wall:` terrain per site (ART.md 17), `fort` the default. 2026-11-29: 58 sites, 38 roads; worldgen `town:` (kit
  props on streets, interim); sites at the bible's coordinates, the land fitted to them (`fitLand`); grid 64, rivers
  ≥ 3; joins 0.
- [x] 3.2 `tools/worldgen.js`: multi-home levels, keep slots, new terrain. 2026-11-30: `homes:`, door pockets
  (`Explore.levelAt`, not yet read by encounters); `keep:`/`overlays:`; `bands:` (thorn, snow, glacier, dunes, salt,
  cenotes, sinkholes; Frost Line 1.25 km); sea `≊`; barge = ferry landings (ruled). Joins 0. Preview v12.
- [x] 3.3 Move content: mill cellars -> Karvar; temple door -> Goblin Wastes; labyrinth -> north of Eyenome.
  2026-11-29 with 3.1: Shiwgoiwo's stamp and `stonebridge` place at Karvar; temple at bz_6_5; labyrinth a door
  (phase 5); the old gorge and its minotaurs gone.
- [x] 3.4 Settlements as overworld clusters (§3, ruled 2026-11-29: seamless, no town maps, no city pictures): citygen
  and `tools/buildings.py` lay kit buildings, streets, walls into the overworld place; services and citizens on
  squares; retire `*_city` maps and `data/cities.yaml` town places; every tier, walked cities in order.
  2026-11-30 (part): town records reached from the overworld (`enter {town}`, record `at`); Zhomelonga's plan laid in
  (citygen stamp, `town.plan`); Isdi, Iitanii, Muawea, Migbo, Karvar: `town.record`, six service doors each; all `C`
  doors and town maps gone; `town.margin`; roads leave by the gate. Visible doors (signs per service and kit,
  `doorSprites`); 30 more town records (draft). 2026-11-30: Isdi (58×50, Barjiy kits) and Iitanii (40×52, three rings) street plans;
  both sites moved ≈1° off the bible's points so the plans clear neighbours (ruled fine). Sozhozengo, Edhavab,
  Insoma, Muulautlu, Ixiumu, Moelra plans laid (2026-11-30); sites moved where plans overlapped (`tools/sitegaps.js`):
  Insoma, Muulautlu, Edhavab, Udhavab, Eimouch. Every walked city has a plan.
- [x] 3.5 Starts: New Game choice of Isdi, Zhomelonga, Iitanii; `start.yaml` per start; home and respawn (D2, D3).
  2026-11-30: `starts:`, `world.home`; start-city cards on the heroes screen; wake and rise again at home.
- [x] 3.5a Rename ids (D9). 2026-11-30: isdi, iitanii, migbo, muawea, zhomelonga, karvar (places, shops,
  factions, citygen key); "The Maze". No save migration (ruled).
- [x] 3.6 Followers: `start.yaml` homes, conditions (data first; `src/game/companions.js` if needed). 2026-11-30:
  homes per §8; pool heroes wait at `world.home`; `join` conditions (Cond) and `fee`; fallen rise at home.
- [x] 3.7 Encounters and wanderers by region and tier. 2026-11-30: `wander:`/`standing:` per band and biome;
  lists cut to the place's levels; 47 standing groups at `levelAt`; outdoor wander chance 0.35 -> 0.08 (PROVISIONAL,
  sim/FINDINGS.md).
- [x] 3.8 Checks: tests, validate, pace, walls/diagonals/joins, tiers; screenshots (start, road, gate, door).
  2026-11-30: `CHECKS.md`. Joins, diagonals, walls 0; all doors reachable (Zhomelonga forge door fixed); 6 standing
  groups under 50% at 2 heroes (kobold band size fixed by level: proposal).
- [x] 3.9 Update `METHOD.md`; regenerate `w1-gaps.md`. 2026-11-30: METHOD rewritten to the current passes; layout
  `gaps:` current.

- [x] 3.10 **World finish** (the user, 2026-11-30: tiles and a clean map first; dungeons after, stand-ins fine; no
  sprites; PixelLab cap 1200, tiles only). Steps:
  - [x] a. `tools/w1sheet.py`: a raw PixelLab sheet -> the `w1` look (each chained ground swapped pixel for pixel to
    w1's toned tile; the rest graded as `tools/grade.py`; savanna toned) and its `-cut`. Checked: w1 grounds = raw
    ground graded + motifs out (plaingrounds), so a pixel match is exact. 2026-11-30: done; 27 grounds mapped.
  - [x] b. Sort tile pass 2 by use (`assets/wip/pass2/README.md` "Use": overworld, town, dungeon). Dungeon sets wait
    for phase 5. 2026-11-30: done (README "Use").
  - [x] c. Overworld: wire each overworld set as a `w1` terrain (letter in `data/rules.yaml`), laid by worldgen from
    the GIS cells (biome, relief, wetness, temperature) or bands; regenerate, joins 0, look per region. 2026-11-30 (part): band `w1_ground` (rules gain `inland`, `elev`); heath ♧
    (H), flowers ✿ (G), tallgrass ⫶ (dry), mud ⌧, erg ∿ (D inland), mangrove ⧖ (J coast); seen. Batches 2-3: band
    `exeomo_ash` (ash ⁖ inverted corners, crust ⁙, obsidian ◆); tundra ⸙ on snow; shore rocks ⁜; deep ▓ (J pool
    hearts); oakwood ♣ (G), pinewood ♠ (H), snowwood ⍋ (frost forest); badlands ⌓ (Goblin Wastes); peat ≀ (G bogs);
    rule options `rim`; snow mapped in `w1-grounds.json`; seen. Cliffs: mesa ⊓ (Goblin Wastes, dry), chalk ⊔ (G/H
    coast), `like: forest`; rule options `block` (whole 2x2), `apart`; diagonal-only blocks and blocks later passes
    broke are put back; 0 cliff corners; seen. Skipped: crevasse (reads raised, not a hole), frostforest (snowwood
    covers it). Reeds ⫼ on lake margins (G/H; rule option
    `shore`). Closed 2026-11-30. Not laid, no clear home: lakeice, snowmeadow, oasis2 (terrains exist), scree_granite,
    cenotetop, junglecanopy, bamboo (weak); reefshallows (sea only: after e's sea hue), fordstones (fords, e).
  - [x] d. Towns: paving per culture in citygen streets; quays, decks. 2026-11-30: `stamp.street` per town
    (`cities.yaml` -> town plan `street:` -> worldgen lays it for `+` and doors on the street): jade ⊡ (Zhomelonga,
    Sozhozengo), granite ⊟ (Isdi), brick ⊠ (Iitanii), sandstone ⊗ (Edhavab, Muulautlu), basalt ⊘ (Insoma, Ixiumu),
    limestone ⊕ (Moelra); brick, sandstone `--mute`; seen. Quays and decks: the plank decks already laid serve; pass-2
    quay, deck_stilts, plankbridge2, gravelpath, graveyard, stockade, junglepave, saltglaze not laid (no need shown).
  - [x] e. Open items in `HANDOFF.md` "Open world", "Art and maps" (square stamps, GIS check, cenote join, coast,
    cyan fringe, liquid rims, sea hue). 2026-11-30: land round a stamp round and ragged (noisy reach, round corners),
    beached where it was sea; GIS checked (regions, relief agree; Isdi's west rock is the range on `W1_elev`); cenote
    top: pass-2 cenotetop as `limestone` ⊝, a ring round every pit, tileset field `tops` (the rim takes it for its top:
    no face, no water edge); sea along a place edge with no place beyond (2-14 squares, ragged); cyan fringe: grass
    picks the sheet for the ground a lower quarter is built on (trail over floor), reedbed cut peeled
    (`cutsheet.py --peel`); paving edges seen clean. Kept: sea hue (seen, reads as sea). Open: liquid rims (no
    overworld foot art; pass-2 feet are cave rock, phase 5).
  - [x] f. Checks (CHECKS.md), region screenshots, preview republished. 2026-11-30: all clean; v12 republished.

## Phase 4. Dungeon plans (`DUNGEONS.md`)
- [x] 4.1 One plan per dungeon from the template, in order. 2026-11-30: 20 drafts in `dungeons/` (14 rows; perils split
  in five); each ends with "Rulings wanted".
- [ ] 4.2 **Ruling** per plan. 2026-11-30: cross-plan items ruled (`DUNGEONS.md`); Jabiku, spectres, Moon Night ruled.
  2026-12-05: High Road pass ruled (plan "Rulings").

## Phase 5. Build dungeons
- [x] 5.0 Calendar: days, nights, named nights and dates for events (Moon Night, Ihizingo's eleven nights, salvage
  sale); `data/` calendar, shown on rest. Before the first plan that needs it. 2026-11-30: `CALENDAR.md`; months
  draft (12 × 30, PROVISIONAL); conds `calendar`, `night`, `moon`, `part`, `cycle`.
- [ ] 5.1 In order, one branch each: maps, data, encounters, art, checks, sims. Tick plan and `DUNGEONS.md` row.
  2026-12-05: row 1 High Road pass built (plan "Built"): A, S, D as layout stamps, C as pass rooms; B new, D2 and E
  redrawn; 11 factions, 3 quests, 20 NPCs; tiers, crawl, pace in `sim/FINDINGS.md`. Waits: the user plays it.
  2026-12-05: row 2 Karvar cellars built on defaults (the user: defaults, no asking; world first, quests later).
  2026-12-05: row 3 Lost temple: T1 court and the Eye on the overworld, T5d new, interiors relinked and repopulated.
  2026-12-05: row 4 Exeomo mine: caldera floor marks, chimney and gallery new, the court as NPCs, giants social.
  2026-12-05: row 5 Chejeumu: Wet Road Company raiders retiered, C1 marks, cellars new, hero-stone recast.
  2026-12-05: row 6 Drowned Ingouma: areas 1-2 one overlay stamp, every key marked, seven NPCs; 3-4 after the labyrinth.
  2026-12-05: row 7 Ihizingo: Lines and Crown one overlay, snake mines and children's stair doors, five NPCs.
  2026-12-05: row 8 Inggomi: line and Burn one overlay, Quiet House and Cistern doors (bible grids at 2x), six NPCs.
  2026-12-05: row 9 smaller perils: salt caves, salted fields, Omomi, Ibrati, Nombangom catacombs: marks and one door each.
  2026-12-05: row 10 Labyrinth: Outer Ring overlay (bible grid 2x), Horn-Halls door, three minotaur standings; 3-4 later.
  2026-12-07: row 11 Ritromgago: hill overlay (grid 1.5x, site 1.1° S), Drain, dig and tomb doors (grids 2x), 13 NPCs.
  2026-12-07: row 12 Ngoumigami: Dune Town overlay (grid 1.5x, site 0.95° S), Strata and Far House doors, 8 NPCs; the Examination as topics.
  2026-12-07: row 13 Shegambea: Wolf Wards and Nine Sacks one overlay (36 × 44, east edge), Green Hall and Fever Gardens doors, 10 NPCs; customs as flags, Moon Night on the calendar (`moon: full`).
  2026-12-07: row 14 Ice fortress: Frost Line overlay (48 × 36, road from Tsitnii), Warrens, Hold and Court doors, 6 NPCs; the White as talk, no cold rule.
  2026-12-07: Drowned Ingouma 3-4: Silt Halls and Deep Throne doors (bible grids 2x), Down Stair linked, 3 NPCs; the Judgement as a topic.
  2026-12-07: Labyrinth 3-4: Centre and Tithe Road ends (bible grids 2x), the Last Door and the Gnaw joined to Ingouma; the Mother as talk and an epic fight.
  2026-12-12: flags tidy: `tools/flags.js`; 6 read-never-set fixed (Venril, Zhulu-Mazhaze, Javar, Lodge oath setters; `palace_throne`, `old_wound` retired).

## Phase 6. Town art (critique of 2026-12-07; `ART.md` "Town art pass")
- [x] 6.1 Isdi free fixes: paving, shadows, tree scale, one sign per door, party spread, street props, hero art off NPCs.
- [x] 6.2 Walls and roofs: re-rolled Barjiy house and civic kits (staggered ashlar, rowed slate/tile); `windows: none`.
- [x] 6.3 Road verges (decor along paving seams); Isdi lawns to layered grass.
  2026-12-11: tiler decor `seam` (tufts, stones along a side meeting the `over` ground) on `pave-granite`, `lane`. Lawns: `,` is the overhaul's root grass already.
- [x] 6.4 Same pass for each kit town; `repave.py` per paving set.
  2026-12-11: `seam` verges on pave-brick, -limestone, -saurian (tufts, stones), -sandstone, -basalt (stones). Walls, roofs, paving per town done in C6; `repave.py` dropped (C6 re-rolls would be overwritten).
- [ ] 6.5 Sprites in `docs/guide/SPRITES.md`: needs a user budget (none set).
  2026-12-11: group 1 (10 town figures, 11 characters) made and wired, 112 gens (the user: do group 1, measure). Rows 1-2 (6 western townsfolk, 6 recurring monsters) done, 146 gens. Bestiary: `tools/bestiary.js`. Rest: user to rank.
- [x] 6.6 Art pass pilot (`ART.md` "Art pass"): earth grade, hour tint, slate fog, band patch minimum, gcliff2, dunes3.
- [ ] 6.7 Art pass roll-out: re-roll the sets the pilot shows worst, per yield; ≤ 1000 credits in all.
