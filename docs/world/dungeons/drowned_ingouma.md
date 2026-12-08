# Drowned Ingouma
Status: ruled 2026-12-05 (defaults); areas 1-2 built 2026-12-05 (branch `drowned-ingouma`); 3-4 built 2026-12-07. Was: draft (2026-11-30). Bible: `notes/bible/drafts/dungeon_ingouma.md` ("The place", "History", "What Quxamba wants now", "The two claims", "The people of Ingouma", Areas 1-4, "The King's Memory", "The Judgement", "Allies among the denizens", "A truce", "Three ways through", "Ties", "Endings", "Revisits", "Art"); `part_ixiumu.md` Exits. Cited, not pasted.

Tier I-IV. Door: bz_5_10 [16,26], trail from `ixiumu` (OVERWORLD §7; AUDIT row). Open land L3; area 1 L2 (§6, gap -1). Upper Tier I-II, lower III-IV. Walked on the overworld (CLAUDE.md): areas 1 and 2 stand in the shallows, so they are overlays on the slot with water-depth terrain; 3 and 4 lie underground behind the Down Stair and are doors.

## Areas
Footprints are the bible's, in squares (unsure they fit the slot: Ruling 8). Levels: §6 (I 1-3, II 4-5, III 6-7, IV 8-10).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. The Crown and the Reed Wall | I (L2-3) | 80 × 60 | `ingouma` overlay (froglok kit: reed palisade, domed houses, causeway) | new | ~400 living frogloks (Host knights, settlers, pilgrims), Captain Umiwia, Elder Qumbe, Brother Wenmar's barrels, the Assay's salvage tent, an alligator ("the Tax") | The raiding night: hold the wall against ghoul packs and Edembe's feints. The sluice at low water |
| 2. The Wading Streets | II (L4-5) | 70 × 70 | `ingouma_streets` overlay (water-depth terrain: knee, chest, over-head) | new | salvagers, divers, giant eels; at dusk the Unslept; a ghoul nest | The night tide: stand still among the Unslept in the Market of Shells |
| 3. The Silt Halls | III (L6-7) | 80 × 70 | `ingouma_silt` (door: Down Stair `D`) | new | Ombuxe's Choir (40 Unslept), Edembe's ~60 ghouls, the newly turned, Wenmar's barrel-men | The Choir at dusk; the Digging (a fighter can kill a hundred who never strike back) |
| 4. The Deep Throne | IV (L8-9) | 60 × 60 | `ingouma_throne` (door: Throne Stair `X`) | new | Quxamba, Herald Quiwo, the court, Ombeya's pool, the larder | The King's Memory (audience); the feast of the court; the Judgement; the fight |

4 areas, all new. No existing place reuses (no dungeon in data). Reused: tilesets `w1/`, `jungle/`, `outside/`, `temple/` (recoloured), the Ixiumu froglok kit (`ART.md` 11).

Sub-areas (bible keys). 1: Drowned Gate, settlers' rows, reed-temple, Kings' Stair, Host's hall, dive-stage, Still Pond, causeway, Assay tent, landing; the sluice `S`. 2: House of the Sun, salvage houses, Market of Shells, Bell-House, scouts' house, Ice-Split, Iyenja's last stand, eel-pens; Down Stair `D`. 3: Wall of Names, Choir, gnawed barracks, Hall of the Forgetful, Slayer's Niche, Iyenja's Rest, Herald's Post, Patient's cellar, the Digging. 4: feast-floor, Seats of the Kings, Ombeya's pool, throne, larder, undercroft; the Last Door `D`, the Gnaw `G`.

## Entrances and links
| From | To | How |
|---|---|---|
| `ixiumu` trail | 1 | the Wet Road: river and portage by Chejeumu and Omoumu to the Enggomo landing; Chejeumu is a stop (`chejeumu.md`) |
| 1 | 2 | the Drowned Gate (N), the sluice `S`, or the dive-stage (straight down). Gate and sluice are overlay edges (the streets are one open space); the dive-stage drops into the same place |
| 2 | 3 | the Down Stair `D`: a dive of 20 breaths, or a walk with breathing-reeds. Truce-bearers are met at its head at low water |
| 3 | 4 | the Throne Stair `X`, past the Herald's Post (leave or a fight) |
| 4 | labyrinth (bz_4_9) | the Last Door (a living hand opens it from this side) and the Gnaw `G` (small folk and ghouls). Both from the labyrinth's Tithe Road, bible Area 4 key 6; shared with the labyrinth plan |
| 2 | 3 (second) | the eel-pens: a shortcut to `D` through eel water |

## Three settings
Standing: the Host and settlers (`froglok_return`), the Drowned (`ingouma_drowned`), the Assay (`assay`, shared with `high_road_pass.md`). Both claims are real (bible "The two claims"): standing with one lowers the other. A party that fights only for the living is named in the Drowned's song. Gained by deeds the bible lists: hold the wall, clear a drowned hall, bring back a reliquary, recite the seven kings (living); trade songs, return a name to the Wall, carry Iwomba's letters (dead).

Water is the terrain: knee-deep costs ticks, chest-deep slows every swing, over-head drowns plate. The Drowned know it (Ruling 3).

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | Wall-top defence on the raiding night; the wall funnels ghouls into one rank. Edembe feints at the sluice. Plate holds the wall | The sluice at low water; the dive-stage with breathing-reeds. Walk the causeway between barges | Umiwia and the Host: commissions, the wall's watch. Qumbe lends Iyenja's staff for one of "ours" brought back. Quiwo's monthly truce-reed at the gate. Javarmir's foreman (the Assay) is a talk to turn against its own sales |
| 2 | Ghoul packs bite to stiffen limbs; eels in the chest-deep. Plate drowns you in the streets: fight from roofs or leave armor. A salvage crew cornered on a roof | The night tide: standing still and silent among the Unslept is safe. Ring the Bell-House at noon: Quiwo comes up for a parley | Bell-House parley; the scouts' tags; Ice-Split stone carried to Ixiumu as evidence |
| 3 | Edembe's barracks (about 60). The Digging is a slaughter of passive dead (is it murder? the Drowned count the names). Ghoul packs at the Choir | The Choir ignores the still; Hall of the Forgetful (the newly turned will not fight their knights); Edembe's raiders sleep by day | Choir: trade a living song for a drowned one. Ombuxe and the Wall of Names (ask first; copying angers). Iwomba opens the Hall. Wenmar's cellar (his orders are signed) |
| 4 | Quxamba with a ghoul's speed and a king's training, plus the court. Killing in front of Ombeya's pool turns the court on you | The feast: the crown sits on a stone beside the king. The larder (two scouts alive). The Gnaw leads in from the bottom | The King's Memory: a full social fight, hunger is the clock; lucid topics (kings, songs, the Sun, ice, the white shape), danger topics (Ombeya, the tithe, copper tags). The pearl rope, a true verse, the name `Umuzeqa` buy patience. The Judgement |

Ways through (all three per area): 1 hold the wall / the sluice and dive-stage / Umiwia's commission and Qumbe's staff-loan. 2 roofs and the eels / the night tide / the Bell-House parley. 3 the barracks / the Choir's silence and the Hall / the Choir's trade and the Wall. 4 the fight / the feast and the Gnaw / the King's Memory or Judgement.

## Endings and flags (bible "Endings")
Cleared by force, a truce, rest, turned, left alone. A truce needs both sides to give (bible "A truce"). A rest needs the lost temple's rite (`lost_temple.md`) and Umuzeqa saying his name. Not built now: Act V Ritromgago march, the Eldest turn, the labyrinth's Umuze death.

## Reused
- Nothing from `places.yaml`: no Ingouma dungeon exists.
- Tilesets (bible Art): `w1/`, `jungle/`, `outside/` for lake and wading; `temple/` recoloured black-green for the Silt Halls and the pool; new tiles: domed half-drowned and roof-only froglok houses (shared with the labyrinth King-Town), water-depth overlays, silt walls and domes, reed palisade.
- Ground `~` deep water (no walk) and `_` shallows exist in `rules.yaml`; wading depths do not (Ruling 3).

## Monsters and NPCs
M = heroes for an even fight (`tools/tiers.js`: tier 1 .35, 2 .6, 3 1, 4 2, 5 3.5, 6 epic). Targets, not measured. No ghoul, unslept, froglok-knight or eel monster exists; `zombie`, `ghost`, `alligator` do. "data" = new `monsters.yaml` entry on existing art.

| Who | Id | Sprite (have / need: one line) | Target M |
|---|---|---|---|
| Ghoul (froglok) | `frogGhoul` (data) | have `froglok-zombie` (older sheet, facing left). Need: gaunt grey froglok, long claws, milk eyes. Stand-in: `froglok-zombie` | 0.6 |
| Newly turned | `frogGhoulNew` (data) | have `froglok-zombie`, green tint | 0.35 |
| Unslept | `unslept` (data) | have `ghost`, tint, or `froglok-zombie` with float. Need: floating drowned froglok woman, lake-weed hair | 1 |
| Giant eel | `giantEel` (data, shared with Chejeumu) | have `alligator` tint scaled. Need (optional): giant black lake eel | 0.6 |
| Alligator "the Tax" | `alligator` | have | 1 |
| Knight Edembe | `frogKnightGhoul` (data) | have `krump` (knight), tint grey. Need (optional): throat-gnawed lily-pad plate | 2 |
| Herald Quiwo | NPC / `frogHerald` | have `froglok-zombie` + tabard. Need (optional): tall ghoul herald, green reed | 1 |
| Singer Ombuxe | NPC | have `ghost` tint. Same need as Unslept | n/a |
| Quxamba | `quxamba` (data, boss) | have `froglok-zombie` scaled 1.6, tint grey-white. Need (blocking? no: stand-in works): huge ancient froglok king, swollen throat-sac, wired reed-gold crown | 4 (with court) |
| Iwomba | NPC | have `froglok-zombie`, green | n/a |
| Umiwia | NPC | have `krump`, edit | n/a |
| Qumbe | NPC | have `froglok` in white clay (tint) | n/a |
| Wenmar | NPC | have Old_Man in grey (`ambassador` stand-in if missing) | n/a |
| Assay foreman | NPC | have `farmer` / `ambassador` | n/a |
| Settlers, pilgrims, Host knights | NPCs | have `froglok`, `krump` | n/a |
| Ombeya | prop | need: a girl in a reed crown under black water (stand-in: `standing_stone`). No animation | n/a |

Sprite needs: 0 blocking, 6 optional (ghoul, Unslept, eel, Edembe, Quiwo, Quxamba), each with a stand-in above. Ghoul, Unslept, Quxamba are the ones that sell the place; none animated beyond existing sheets. Budget spent: ask before generating.

## Art (never create_character)
Props wanted, stand-in in brackets: Kings' Stair carved stone [standing_stone], coral staff [staff], collar-tags [coins], pearl-knot cords [note text], bronze bell [bell], sun-mosaic [rug], three dragon scales [chest], ice-split dyke blocks [rubble], Patient barrels [barrels], cracked seat [throne], founder's tablet [note], Last Door [gate], Ombeya's pool [fountain]. No new animation. Knots: note text only.

## Quests and flags
Proposed: `ingouma_wall_held`, `sluice_dropped`, `bell_rung_noon`, `choir_song_traded`, `name_returned`, `iwomba_letters`, `iyenja_raised`, `edembe_beaten`, `quxamba_audience`, `quxamba_judged`, `ingouma_truce`, `ingouma_rest`. Quests: "The Raiding Night" (1, Tier I), "Scouts in the larder" (2-4, Iyenxa), "Names for the Wall" (3), "The Judgement" (4). Factions: add `froglok_return`, `ingouma_drowned`; `assay` shared with `high_road_pass.md` (Ruling 9).

## Sims: tiers.js --enc, crawl.js, pace.js (≈ a day an area)
Once data exists (placeholders in angle brackets):
```
node tools/tiers.js frogGhoul frogGhoulNew unslept giantEel frogKnightGhoul quxamba --n 24
node tools/tiers.js --enc ingouma/<raid> --enc ingouma_streets/<tide> --enc ingouma_silt/<barracks> --enc ingouma_throne/<king>
node sim/crawl.js ingouma_silt ingouma_throne --n 30 --party 3 --metrics
node sim/crawl.js ingouma_silt ingouma_throne --campaign --party 3
node tools/pace.js ingouma_silt
node tools/pace.js ingouma_throne
```
Areas 1-2 are overlays: check by `--enc` and walking; sweep doors only (Ruling 7). Targets: 1 cleared by a party of 3 at L2-3 with one rest; 2 at L4-5 without plate; 3 at L6; 4 at L8+, by audience at L6+ if the topics are known. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps (1-2 overlay, 3-4 doors) - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace (3-4) - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-05)
| Area | Place | What |
|---|---|---|
| 1, 2 | layout site `ingouma` (bz_5_10): one 40 × 28 stamp, the bible's two grids (area 2 north of the Reed Wall) | every bible key as a mark: House of the Sun, salvage houses (ghouls), Market of Shells (Unslept, docile), Bell-House, scouts' house (nest), Ice-Split, Iyenja's last stand, eel-pens, Down Stair (stub note); Drowned Gate (Umiwia), sluice (ghouls, peace `quiwo_truce`), reed-temple (Qumbe), Kings' Stair, Host's hall, dive-stage (Iwomba), Still Pond, causeway (the Tax, docile), Assay tent, Enggomo landing (Wenmar); Quiwo at the rows |
| 3 | `ingouma_silt` 80 × 26 (bible grid 2x; niche and Rest opened), door: the Down Stair `ι` (bz_5_10) | Wall of Names (`ig_wall_names`); Choir (Ombuxe: song `ig_choir_song`, copy `ig_wall_copied`; Unslept docile); gnawed barracks (Edembe; raiders, peace `quiwo_truce` or `ig_edembe_bested`); Hall of the Forgetful (docile, parley Iwomba, peace `iwomba_letter`); Slayer's Niche (`slayer_hilt`); Iyenja's Rest (`ig_iyenja_found`); Patient's cellar (`ig_wenmar_orders`), barrel chest; the Digging (docile); Herald's Post (docile, parley Quiwo, peace `quiwo_truce`); Throne Stair |
| 4 | `ingouma_throne` 80 × 30 (bible grid 2x; pool, barracks door and Gnaw joined) | feast-floor (court docile, peace `quiwo_truce`), the crown (`ig_crown_taken`); Seats; Ombeya's pool (note); throne (Quxamba: kings, Sun, ice `ig_white_shape`, knots `ig_knots_read` (needs `iitanii_knots_rubbed`, no setter), Judgement `ig_judgement` (needs `white_confession`), rest `ig_king_rests`); bargain-tablet (`ig_tablet_read`); king's guard (Quxamba and 2 leaders, docile, parley); larder (`ig_scouts_found`); undercroft crews; Last Door and Gnaw as notes (labyrinth area 4 not built) |

New: factions `froglok_return`, `ingouma_drowned` (`assay` reused); monsters `ghoul`, `ghoulPackLeader`, `unslept`;
NPCs `umiwia`, `qumbe`, `quiwo`, `wenmar`, `iwomba`, `assay_foreman`, `host_knights`; 3-4: `ombuxe`, `edembe`, `quxamba`, monster `quxambaKing` (set tier 3: M 1.15 alone), goods `slayer_hilt`, `ingouma_crown`. `giantEel` raised (both eel
groups were 100%). Flags: `reed_wall_asked`, `quiwo_truce`, `iwomba_letter`, `house_of_sun_seen`, `ice_split_seen`.
Departures: footprints are the bible grids at one square per cell (40 × 14 and 40 × 14), not 80 × 60 and 70 × 70;
the Reed Wall is reeds (walkable), not a wall; water depths stand-in (Ruling 3: knee and chest -> shallows,
over-head -> deep). Not built: depth terrain, drowning, ghoul bite, raiding night, night tide, sale-night clock; 3-4: the Choir at dusk, Quxamba's hunger clock, Ombeya's pool turning a parley, the Last Door and the Gnaw (wait for labyrinth area 4), Iyenja carried up, the Judgement's three ends beyond rest.

## Rulings (the user, 2026-12-05: all defaults)
1. Scope now. Build areas 1-2 (Tier I-II, Isdi ring) first; 3-4 (III-IV) after the labyrinth. Default: yes, plan all four, build 1-2, stub the Down Stair as a sealed hatch.
2. Raiding-night clock. Edembe's raids follow the Assay's sale nights. Default: the party's own salvage purchases (or the tent's schedule) set the night; no fixed date.
3. Water depths. Only `shallows` (cost 1) and `deepWater` (no walk) exist. Default: add `wading` (cost 2), `chest` (cost 3, swing slower) and `submerged` (swim: heavy armor drowns, light armor penalty) terrain; melee HANDOFF item. Stand-in: `shallows` and `deepWater`.
4. The bible's drowning rule ("over your head, heavy plate drowns"): lethal, binary. Default: drowning is a countdown from breath, plate cuts it to a few beats; breathing-reeds remove it.
5. Ghoul bite. "Stiffens limbs": a condition. Default: a stack that adds recovery ticks, no HP loss; check it exists in `src/rules`.
6. Unslept and Quxamba pace. Hunger is the audience clock. Default: a `beat`-counted social timer; talk system must support topic narrowing (check `src/game`).
7. Overlay areas 1 and 2 have no `crawl.js` sweep. Accept sweeping doors only?
8. Footprints are the bible's, on a 64 slot: 80 × 60 plus 70 × 70 plus the causeway exceed it. Default: keep, overlays may cross slot edges (§1a); pace sim decides.
9. Factions: `froglok_return`, `ingouma_drowned`, `assay`. Or one standing per bible leader (Umiwia, Ombuxe, Quxamba)? Default: three.
10. Truce vs Judgement: both endgame arcs. Default: plan, do not build; the Judgement needs the ice-fortress confession (unbuilt).
