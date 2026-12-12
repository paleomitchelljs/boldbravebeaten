# World: open items

Plan: `PLAN.md`. Full text and done items: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Rulings
- [x] Cities (2026-11-29): open-world clusters of buildings, never one picture or decor item. `city_*` removed.
  Seamless: no separate town maps. Towns and villages too (OVERWORLD §3).
- [x] Dungeon sites (2026-11-29): same rule. A ruin, drowned city or fortress is built on the surface as terrain and
  buildings, or goes underground with only its entrance on the surface; never one picture. `entry_` ingouma, ihizingo, shegambea, omomi, inggomi removed. Kept as a mouth or one building
  inside a built site only: gnoll_burrows, ice_snout, labyrinth, salt_caves, ritromgago, library, namba.
- [x] Land v sites (2026-11-29): the land gives way to the bible's coordinates (CLAUDE.md). 3.1 laid that way.
- [x] Saves (2026-11-29): no compatibility work until the HANDOFF work is done.
- [ ] Look at the preview (v12, 3.10 done): https://claude.ai/artifact/PndLzWQm8YhdDx1c34ev1z.
- [x] Fauna (2026-11-29): reptiles on W1, mammals on Uvue. Dwarves include gnomes (Exeomo crew from Mihlin). New
  characters placed (bible `art_inventory.md`); new dungeon Namba (§2); the White redrawn to its sprite. Open:
  Nambawia: laid at 3.1; Namba's door just east of the town.
- [x] City walls (2026-11-29): each city its own wall, at least one per state. List and cost: `ART.md` 17. Needs a
  PixelLab budget.
- [ ] Unsure (§2, §5): Benijim read as Beitjiir; "Naarar salt flats" not in the bible (laid at the river's inland end,
  -101.75, -9.75); ice `slip` terrain (ask melee).
- [x] Barge (2026-11-30): ferry landing at each end (`ferries:`; sprite `fr_jetty` a stand-in).
- [ ] 3.2 calls (2026-11-30): cenote/sinkhole pits block-aligned (cenote tile `like: forest`), 6-8 across (ruled fine,
  the user 2026-11-30); cenotes on J ground and woods (ground alone fit 1). Rim `⊚` walkable but drawn as a wall. Sinkhole centre
  is water until its pit trap is wired. Dunes only within 6 of the coast: the western desert's inland sand has none.
- [ ] Levels v §6: bz_4_9 4 (§6 3), bz_7_1 3 (§6 2): worldgen counts walked places, §6 slots. `levelAt` set on
  wander events; nothing reads it yet (3.7).
- [ ] Mine's groups back after testing? Hall's side duct: give the mine a way in?
- [ ] Bible (`notes/bible/QUEUE.md` Open): Odem Sarm, Kasra Bet name collisions; Ingouma names v lexicon; second audit.

- [ ] Starts (3.5): start blurbs are draft one-liners.
- [x] Followers (3.6): join flags all set (2026-12-12): Jabiku via Venril `dragon` or Zhulu-Mazhaze `jabiku`; Crusader via Lodge `swear` + `deed`. No Lodge faction yet (no standing gift).
  Kalavar: cage at the mud pits, bz_7_9 [11, 29] (High Road, 2026-12-05). New Game offers every preset:
  ruled (the user, 2026-11-30): Beren, Cyrus, Lorc always pickable, not the only ones. Flags: `DUNGEONS.md` list.

- [x] Checks (3.8): group size scales by level (`groupScale`, PROVISIONAL; gorgeHound off W1, raptors). Finer tuning
  held (the user, 2026-11-30: balance broad strokes only). Cyan fringe on the road/grass edge in bz_2_7: fixed 3.10e.
  Jetty sprite tiny.

- [x] Calendar (5.0): ruled fine (the user, 2026-11-30): month names, 12 × 30 kept. Open: festivals (Night of Masks, Night of Ebb)
  not events; `assay_sale` weekly placeholder (Ingouma plan: purchases set it); stormy nights need weather or a flag.
- [ ] Art (PixelLab step 1, done 2026-11-30, 235, balance 6717): kits Iitanii, Emagrip, Free Cities; jetty `fr_barge`;
  7 city walls (`wall_<city>`). Iitanii house kit all red (no limestone above); Emagrip house grey, not white; Iitanii
  wall face all brick. Sharjavar stockade (C) not bought. Jetty, Muulautlu wall not seen in game.
- [ ] PixelLab to 7000 (done 2026-11-30, 7009 used, balance 2991): tile pass 2 batches 7-8 (48 sets, `assets/wip/pass2/`),
  none wired. Step 2 + 4 animations (ledger "Cycle of 2026-11-30"): gaps filled; the user's figures and the White
  (`the-white`) animated and in `art.yaml`, not yet given to monsters (phase 5). No idle anims for them.
  Step 3, sprites for the user to make: vampire; Kawe; human statue (Moelra's Clearer). Stand-ins (a monster drawn
  with another figure's art) to check: legionnaire, slaver, warlord (now Islag, `orc-emperor`); prophet dropped. Efreet lord now the efreeti drawn larger
  (the user, 2026-11-30); Avatar of Fear kept unique. One efreet (ruled, the user 2026-11-30): the lord, with two fire
  elementals in the pit; lava-lake efreeti and `efreeti` monster dropped; mine plan updated (departs from bible draft).

- [ ] Street plans (3.4): Isdi, Iitanii moved ≈1° off the bible's points (plans would overlap Karvar, Beshwes;
  Insoma, Chirtavi). Ruled (the user, 2026-11-30): site moves fine to prevent overlap. Kit wall faces show a
  regular window-slit grid; door-sign sprites in doorways. (Cyan fringe on paving: seen clean 3.10e.)
  2026-11-30: all walked cities laid. Moves: Insoma 2° SW (Iitanii, Inggomi), Muulautlu 2.25° N (Edhavab,
  Ngoumigami), Edhavab 0.5° E, Udhavab 1.8° E, Eimouch 1° E. Gaps < 3 squares left: Insoma-Inggomi 1.9,
  Numbagagu-Ighumu 2.2, Nambawia-Namba 2.7, Shezheua-salt caves 1.8. Insoma and Moelra plans cross a place edge.
  No human statue sprite (Moelra's Clearer is `hu_milestone`). Moelra Strand: shanties only on row 25.

## Light and vision (the user, 2026-12-09)
- [x] Outdoors: no vision circle (the hour's tint stays). Night glow round the party kept.
- [x] Indoors: the circle is the light carried: goods `torch` 5, `lantern` 7 (shops: Isdi, Muawea, the grand market);
  none: `vision.dark` 1. A new game starts with 2 torches (`start.yaml goods`). Not built: a light spell, torches
  burning down.
- [x] Map lights: legend `light: r` or `vision.lights` by sprite (brazier, torchpost, lanterns), lava ground 2; seen
  within `vision.sight` 20. One fog layer with a hole a light (`mapview.js`). Places with old `look.light` ≥ 14 now
  `look.lit: true` (no circle); the rest dark but for lights. `tests/light.test.js`.
- [ ] User to walk: dark dungeons now need torches; places with few lights may want more (legend `light`), and
  which places are `lit` (sarnak_fort, orc_castle, orc_mines, temple_maze, temple_court2, temple_palace).
- [ ] The fight view has no fog (sight only); the AI's sight ignores light.

## Town art (phase 6)
- [x] 6.3-6.4 (2026-12-11): verges (tiler decor `seam`) on every paving set; Isdi lawns already the root grass.
  Shots `assets/wip/artpass/shots/v63/`, `v64/`. Subtle at play zoom.
- [ ] 6.5 sprites: group 1 done 2026-12-11 (112 gens; SPRITES.md, ledger); rows 1-2 (townsfolk variants, recurring monsters) 146 gens. Bestiary: https://claude.ai/artifact/DjXewMEZCYKc7miB1rpmU5 (`node tools/bestiary.js`, republish after art changes). User to rank the dungeon figures by the measured cost (10 a walker, +6 a fighter). 6.7 roll-out: mostly done by ART-IMPROVEMENT; close or name sets.

## Playtest bugs (the user, 2026-12-12)
- [x] Ten overworld reports plus deep sea, crypt, dark: causes and fixes in `ART-IMPROVEMENT.md` "Playtest bugs".
- [ ] To rule: Moelra's Clean Wall face (Emagrip civic kit, corrugated white): re-roll the kit (PixelLab) or another kit.
- [ ] 86 other dungeon exits have `sprite: none`; those to the open world now show as daylight (`vision.daylight`).
  Inner ones (stair to stair) still invisible: give sprites per tileset, or accept.
- [x] World map: the map overlay's World tab (`overlays.js` `worldMap`): regions visited, one pixel a square in
  tileset terrain colours, buildings roof red; party ring; region name on hover. Local map caption dropped.
- [x] Outdoor local map: the user found it fine in a browser (only headless hangs).
- [x] Crossing between open-world places keeps the view (`mapview` `shift`: figures, camera, painted chunks moved by a
  place; `game.js` `takeStairs`), the trail moved with it: no freeze, no reshuffle. Test `tests/ui-cross.test.js`.
- [ ] User to feel a crossing for any hitch left (headless can't time frames).
- [ ] User to walk: coasts (sea tint, shoals), mountains (slate tiers), Nombangom's temple, a dark dungeon.

## Notes (the user, 2026-12-09; "potentially old")
- [x] Sozhoma Scribe of the Hegemony and other town NPCs use Venril's sprite. Zhomelonga's priests now `dread-shaman`,
  scribes `lizardfolk-alt-purple` (`cities.yaml`, `citizens.yaml`); `art.yaml venril` is `hero: Venril` (validate).
- [x] Lizard guards use human sprites. Checked 2026-12-11: all lizard citizens and guard foes wear lizard art.
- [ ] Houses look made from tiles.
- [ ] Houses pop into view. Props anchored up to 4 squares past a side or 8 below the view now drawn
  (`mapview.js PROP_MARGIN`): tall props slide in. Kit houses are ground tiles (chunks), not props: if they still
  pop, it is chunk build lag; user to say where.
- [ ] Cell transitions are abrupt (note cut off: ask the rest).

## Town art (6.1 done 2026-12-07)
- Isdi: paving redrawn (`tools/repave.py`), ground shadows (`mapview.js` `prop()`), w1 `propScale` trees, one sign
  per double door, followers on own squares, gate props. Shots: before/after at the gate; walls and roofs unchanged.
- Hero art: `art.yaml` `hero:`; validate fails on reuse. Guards, elves, Host knights, dragonborn NPCs, duelist moved
  to generic kinds/species. List: `docs/guide/SPRITES.md`. Ask the user: are `warrior-woman`, `hooded-knight`,
  `hooded-thief`, `thief`, `spellblade`, `wolfpack-bandit` hero art?
- Next: 6.2 walls and roofs (ART.md "Town art pass" 1-2).
- ART-IMPROVEMENT.md phase C done 2026-12-09 (towns: Barjiy kits, paving, storeys, Emagrip grade). Leftovers done (C8,
  2026-12-09): kit doors, Emagrip terracotta roofs, Iitanii warm wall.
- ART-IMPROVEMENT.md G (2026-12-09): sea coasts now have a wadeable shoal ring (`⋍`, walkable: new ways along coasts);
  coast sand only on low or dry land; one-wide spits between waters now wadeable water. User to walk a coast and say
  if the shoals play right.

## Labyrinth 3-4 (built 2026-12-07)
- [ ] User to play: `lab_centre`, `lab_road_n`, `lab_road_s` (Horn-Halls C, Ingouma's Last Door and Gnaw).
- [ ] patientNecromancer M 0.20 (set 1): casters weak in the sim. motherOfHorns epic (6 heroes 42%).
- [ ] Not built: the Making, the Mother's death effects, the boon, the Willing Tithe's politics, the travel screen.

## Drowned Ingouma 3-4 (built 2026-12-07)
- [ ] User to play: `ingouma_silt`, `ingouma_throne` (Down Stair on bz_5_10).
- [ ] quxambaKing M 1.15 (target 3.5, set 3). Raiders (4 ghouls) at L6: 25% for 2-3 heroes.
- [ ] Not built: Choir at dusk, hunger clock, Ombeya's pool, Iyenja carried up.

## Ice fortress (5.1 row 14, built 2026-12-07)
- [ ] User to play: site `ice_fortress` (bz_7_7 / bz_8_7), Warrens, Hold, Court.
- [ ] Off tier: iceGoblin M 0.66 (set 2), iceGiantWarden 3.0 (set 5: the wall). Raid at land L2: 0-25%.
- [ ] Cold rule (Ruling 1) not built: shared with melee (OVERWORLD §6). Also not built: whiteout, calving timing,
  the White's fight and dusk, avalanche, frost-heart ends, cap state.

## Shegambea (5.1 row 13, built 2026-12-07)
- [ ] User to play: site `shegambea` (bz_2_8), Green Hall, Fever Gardens.
- [ ] Wolf fights at the land's L2: 2-3 heroes 8-17% (Ruling 1: a known horror). Hall bone guard (3) 0% for 2 heroes.
- [ ] Not built: day/night hunting, the Audience's regard and ranks, the Pardon, customs broken by
  acts, the one-to-one duel, burning the gardens, Venril as a fight, Sozhozengo's quests.

## Ngoumigami (5.1 row 12, built 2026-12-07)
- [ ] User to play: site `ngoumigami` (bz_7_1), Strata, Far House.
- [ ] Not built: sandstorm, Sink collapse, the Hush's aisles, fever, ghosts' gifts and the seven, Kingless Ward gate,
  burning books, Xalgoz as a fight, the name's other fates.

## Ritromgago (5.1 row 11, built 2026-12-07)
- [ ] User to play: site `ritromgago` (bz_2_7/bz_2_6), Drain, dig, tomb; salt caves long gallery to the dig.
- [ ] Not built: Feast riot, strike event, Guard storm, Nine at dawn, Remnant, Dream stages, bones' fate, auction rivals.
- [ ] Off tier: `shrineGuard` M 1.0 (target 0.6), `brineWarden` M 1.0 (2; two per encounter), `mujugaziRider` 0.28
  (0.6; three per encounter). Tier fields set to measured.
- [x] Jabiku's join setters built 2026-12-12 (`venril_npc` `dragon`, new `zhulu_mazhaze` in Numbagagu). `first_slain_name`: Xalgoz.

## Labyrinth (5.1 row 10, areas 1-2 built 2026-12-05)
- [ ] User to play: site `labyrinth` (bz_4_9/bz_4_10), the Horn-Halls.
- [ ] Centre and Tithe Road after Ingouma 3-4; Breathing Walls, charge rule, Horn-Duel not built.
- [ ] East patrol (2 raiders) 100% at L6, west 63%: check why the pair is soft.

## Smaller perils (5.1 row 9, built 2026-12-05)
- [ ] User to play: salt caves, salted fields, Omomi, Ibrati, Nombangom catacombs.
- [ ] Minotaur soft at L5 (94% / 100%); `nb_priest` unplaced (town has no temple mark).
- [ ] Not built: brine sinks, glass hazard, stormy night, dawn clock, salt-dead sale.

## Inggomi (5.1 row 8, built 2026-12-05)
- [ ] User to play: site `inggomi` (bz_5_2), Quiet House, Cistern.
- [ ] The song as leash, ash-ghosts on flame, Ime's mercy: area scripts not built.

## Ihizingo (5.1 row 7, built 2026-12-05)
- [ ] User to play: site `ihizingo` (bz_4_2/bz_5_2), snake mines, children's stair.
- [ ] Nights clock, layer weapons (ghosts docile till then), Little Crown as a kit cluster.

## Drowned Ingouma (5.1 row 6, areas 1-2 built 2026-12-05)
- [ ] User to play: site `ingouma` on bz_5_10 (Reed Wall, Wading Streets).
- [ ] Areas 3-4 (Silt Halls, Deep Throne) after the labyrinth; Down Stair is a note.
- [ ] Depth terrain and drowning (Rulings 3-4, shared with Chejeumu C3): melee ask.

## Chejeumu (5.1 row 5, built 2026-12-05)
- [ ] User to play: bz_5_10 ruin, Hero-Hall, Flooded Cellars.
- [x] Eels soft: `giantEel` raised (63% / 94%).
- [ ] `old_wound` topic still cites Suracayl.

## Exeomo mine (5.1 row 4, built 2026-12-05)
- [ ] User to play: caldera floor (bz_5_8), Counting-House, Cinder Caves, chimney, pens, gallery, Forge-Hall, Throat.
- [ ] Not built: plan "Built" list (heat, eruption, quota bell, strike, Pyre, ferry, Pavur's release, endings).

## Lost temple (5.1 row 3, built 2026-12-05)
- [ ] User to play: the court and the Eye (bz_6_5), sewers, maze, pyramid, palace, Keeper's stair, ritual, the Deep.
- [ ] Interior maps kept, not redrawn to the bible's layouts and sizes; Statues one a group until breath is built.
- [ ] bz_6_5 still named "Lake Birasah"; the court has no name of its own on screen.
- [ ] Not built: plan "Built" list (breath, scald, wall vote, stillable Eater, Eye item, Rite, quests, raised wall).

## Karvar cellars (5.1 row 2, built 2026-12-05)
- [ ] User to play: mill store arch (`cellar_key` off the captain) -> sealed rooms -> breach -> Deep Den.
- [ ] Not built: plan "Built" list (pen tunnel mouth, ghosts hostile on looting, two quests, cellar tiles).

## High Road pass (5.1 row 1, built 2026-12-05)
- [ ] User to play: warrens (bz_7_10 west), the pass (Mir Well to Sharjavar), the valley and the Camp, the den.
- [ ] Not built: plan "Built" list (musk town penalty, goat path, toll bridge, Level duels, two quests, vat hazard,
  one-on-one duels, Islag's money route). Arvir no longer in the valley; `arvir_bargain` unreachable.
- [ ] Sharjavar's Barjiy buildings (`is_*`) overhang the 7-wide strip (screenshot 2026-12-05); kit scale (Art and maps).
- [ ] `orc_castle` 56 × 48 rooms read empty at bible size; furniture thin. Front gate unclearable by design (crawl 0/30).
- [ ] Legionnaire, slaver off tier (M 0.87, 0.86; retiers wait).

## Play notes (2026-11-11)
- [ ] Random encounters too frequent; foes should stand on the map unless resting. Monsters don't move or patrol.
- [ ] Defeat: old "wake in Stone Bridge" menu; party should reappear together (swap option); save at any village, set
  return place.
- [ ] Merchant and trainer NPCs can't be triggered in town.
- [ ] Heroes: homes for the dragonborn lord and Thysgnon (`OVERWORLD.md` §8). Arvir, Thief: not playable (ruled).
- [ ] Kawe sprite: the user to make (D8).
- [ ] D-pad movement exploring; fight camera should follow a move's reach.
- [ ] Kalavar's east/west walls flipped; kobold den entered north then walked south.

## Game
- [ ] No hiring, restocking, torches, hunger. Nouns scarce. Lore/ritual screen only in the GM table.
- [ ] Content mix: 129 monster squares v 6 asleep, 5 locked, 5 secret, 2 traps, 2 parleys, 1 quest. No social sim.
  Phases 4-5: every plan names three ways through.
- [ ] Cities are menu shells; factions have no standing effects, kos, perks or quests.

## Open world
- [x] Land round stamps (3.10e, 2026-11-30): round, ragged, beached. GIS check: regions and relief agree; Isdi sits at
  the range's south foot (`W1_elev`), its plan on plain ground. Isdi's and Zhomelonga's plans keep straight sea walls.
- [ ] Towns (3.4, 2026-11-30): `makeTown` clusters (kit props, front.png houses); lizard, froglok, sarnak no building
  props. Service doors: a sign per service and kit (`doorSprites`), in front of the doorway, or beside it where the
  street square lay on the way to another door (3 of Isdi's 6). Zhomelonga's plan doors: signs not looked at. 36 town
  records; the 30 new ones (2026-11-30) are draft: blurbs from §3 Style, no factions, no forges, no citizens. No
  citizens in any menu record. Shezheua moved 1° south (its stamp lay over Zhomelonga's
  gate). Migbo side 10 -> 14 (six doors).
- [ ] Doors marked "(phase 5)" are props leading nowhere: ice fortress, labyrinth, Ingouma, Shegambea,
  Inggomi, Ihizingo, salted fields, Ibrati, salt caves, Omomi, Namba, Nombangom catacombs, gnoll burrows.
- [ ] Off the overworld since 3.1: the minotaur gorge (labyrinth phase 5), the spectres (D5: to Ngoumigami). Nsouga
  camp-town and Eirenoumbe not laid (moving-site rule; a mark only).
- [ ] Sharjavar: a widening in the pass with toll houses, not a walled city (stockade wall: ART.md 17, C).
- [ ] City walls: Barjiy granite (`fort`) on every city until `ART.md` 17 is bought; `town.wall` names the terrain per site.
- [ ] `tools/plaingrounds.py` over `assets/wip/w1/plain.json` no longer reproduces the committed plain sheets; `grade.py`
  over the folder re-grades hand-toned sets. Fix before the next full run (`assets/wip/w1/README.md`, 2.4).
- [x] Cenote top (3.10e): limestone ring ⊝ (pass-2 cenotetop) round every pit; tileset `tops`. `joins.js` 0.
- [ ] Repeated band across a coast at a place edge (IMG_7111): not reproduced.
- [ ] Missing joins: hill|savanna, path|savanna, crag|hill, crag|floor, marsh|sand, floor|water, sand|savanna.
- [ ] Pass hamlets props only; gorge and pass have no encounters but minotaurs; 7,7 wandering list empty (D6, D7).
- [ ] Falls only on southward rivers; rivers through canyon walls; temperature unused.
- [ ] Art: dune variety, canopy 2x2 steps. `w1-gaps.md`. (3.10e: sea hue seen, kept; place edges with no place
  beyond are ragged sea.)
- [ ] Encounters (3.7): standing groups few where open ground is scarce (Barjiy 1, Hegemony 5, jungle and desert
  biomes 0). Tier III-IV thin (ogre, drake, wyvern, sarnak knights, big goblin/kobold bands). Gorge hounds and
  ogres: check v the fauna ruling (reptiles on W1). Suracayl and Legion groups wander outside their sites: check v
  bible. Tiers by `levels` and group size only: 3 standing groups checked with tiers.js (L2-3: 75-100% won).

## Walked towns
- [ ] User to see Zhomelonga. Flat-mat roofs, no ships, small palace, ridge seam.
- [ ] Muawea, Isdi, Iitanii, Migbo: plans in `cities.yaml`, ≈3 kits (30 gens) each. Blurbs contradict the bible
  (Muawea lake island v Hill-Port; Iitanii frontier v old core).
- [ ] citygen has one plan style.

## Old content (re-place under the bible, phases 3-5)
- [ ] Wolf encounter: pace not rerun, not tiered.
- [ ] Epic "The Old Wound": opens at the sarnak fort (L3), needs the citadel (L7); Ysa's topic needs glyph or frieze flag.
- [ ] 2026-11-23 zone items: obsolete (zones removed 2026-11-24); check and close.

## Art and maps
- [ ] Liquid against walls: no rim. Needs a wall-foot piece per liquid. Overworld (seen 3.10e, bz_1_5 12,47): granite
  faces drop into sea and lake bare; pass-2 `foot_*` are cave rock (phase 5), no overworld foot.
- [ ] Sewer wall tops lighter than floor; lava blobs repeat on a 3-square grid.
- [ ] Restyle older sets to the lake country look: Tarnhold, pit mud, scree, forest wall, jungle, cinder, mine
  approach, swamp, temple; props and buildings.
- [ ] Buildings out of scale (`front.png` ≈2 squares wide v 73-px heroes).
- [ ] Moving water never watched moving; ford stones and sewer still.
- [ ] Rock has no ground variants.
- [ ] `lift: false` cliff sets; lake fortress upper floor separate; towers small; road won't join paving or soil.
- [ ] Not reviewed for edges: ember_hall, ember_warrens.
- [ ] Sewer diagonal stair-steps; temple areas' open lists (archive); citadel floor too light; grey strip north of south
  hills; trail ends straight at swamp east exit; Tarnhold overlook too low.
- [ ] Wanted: stone deck over lava, bluer oasis, doors for other tilesets, distinct shallow/deep swamp.
- [ ] Not built: web chasm, vestibule statue traps, kobold queen and pups, mine furniture, slaves and slave-cabin quest,
  desert people, inns, Tarnhold.
- [ ] Figures: stand-ins (legionnaire, slaver; Islag on `orc-emperor`; gnolls tinted). Unwired figures: wire,
  refit monster. Floating figures don't bob. Waiting: Tevax unarmed, Nagafen skeleton; widow wanted?; Lizardfolk_Alt2
  missing. Ledger: `docs/guide/ANIMATION-LEDGER.md`.
- [ ] No art: vampire. (2026-11-30: raptor, red drake (Singe), fae drake have art and are wired; "redo Beren, Yuan-Ti,
  skeletons, rats" came from a 2026-11-09 note with no reason given, dropped.)

## UI
- [ ] Pixel theme for parley, title, pack, journal, standing; then creation.
- [ ] Hollin Hills drop frames on iPhone. Followers cluster on exit squares.
