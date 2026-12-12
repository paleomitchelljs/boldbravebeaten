# Lost temple
Status: ruled 2026-12-05 (defaults); built 2026-12-05 (branch `lost-temple`), interiors kept. Bible: `notes/bible/drafts/dungeons_road_wastes.md`, "The lost temple" (areas T1-T5, "Elders and powers", "Three ways through", "Ties", "Art"); `epics.md` (Scale 4 ties).

Tier I-III. Door: bz_6_5 [0,13] (OVERWORLD §7). Open land there L3; area 1 L2 (§6, gap -1).

## Areas
Footprints are squares. Count: 10 rows, 9 existing places (7 redraw, 1 keep+redraw, 1 dropped), 1 new. Levels: T1 2, T2 2-3, T3 4, T4 5-6, T5 6-7 (§6: I 1-3, II 4-5, III 6-7).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| T1 The Court | I | 72×60 (now 32×32) | `temple_court` | redraw | Ntaba villagers (neutral); youngest clutch on the corners; Tuku's fire; Thaarnou's raiders at the breach; alligators at the Eye | Night raid through the breach (hold the wall) |
| T1w The Wall-Tops | I | ring walk, ~72×60 outline, 2 wide (now 13×17) | `temple_wall` | redraw | watch-posts; Shade Council "on the wall" vote | The wall vote (a clutch standing on the wall vetoes) |
| T2 The Sewers | I-II | 60×40 (now 50×34) | `temple_sewer` | keep, redraw | blind crawlers, goblin diggers, alligators in the warm channel | Seal the cold breach under attack from below |
| T3 The Maze | II | 52×52 (now 52×32) | `temple_maze` | redraw (rename "The Maze", D9) | maze-lizards (hunt by sound), 3 Breathing Statues on one pipe, snake | The youngest clutch's trial |
| T4 The Pyramid | II-III | 4 tiers, ~40×40 (now 38×38) | `temple_court2` | redraw | 12 Breathing Statues on tier 2, Thaarnou's archers at the summit, Iisa | The solstice climb |
| T4p The Palace | III | 64×56 with the pyramid (now 42×32) | `temple_palace` | redraw | Statues; the dais (no occupant) | The dais: the empty seat, the name, the diadem |
| T4u Palace upper floor | - | (34×22) | `temple_palace_up` | drop | - | - |
| T5k The Keeper's Stair | III | 22×26 | `temple_palace_stair` | redraw | Nyumbe's rooms; one Statue | Nyumbe takes the party below (standing) |
| T5 The Ritual Chamber | III | 48×40 with the Deep (now 15×14) | `temple_ritual` | redraw | the Midwife; the Eater at the feeding channel | The feeding of the dead; the Stranger's Eye |
| T5d The Drowned Deep | III | ~36×24 | `temple_deep` | new | the Eater's caves; blind crawlers | The swim out under the Eater's noise |

## Entrances and links
- Door: trail to the south gate (bible T1 10) -> `temple_court` `<`. Trail runs through the green pocket; Nsouga is the goblin road in.
- Second way in (§7: sewer): the outfall (T2 8), reached by swimming the Mother's Eye from the overworld cenote; alligators on the way. The breach (T1 8) is a third, goblin-side way.
- Links, bible letters to ids:
  - Court A (maze gate, barred) -> `temple_maze` N. Opens on the council's leave, standing, or a lockpick (TN 12, loud).
  - Court great stair (T4 8, north) -> `temple_court2` first tier.
  - Maze B (lower door) -> `temple_court2` south.
  - Pyramid first-tier causeways north -> `temple_palace` W.
  - Court sewer grate (T1 7) <-> `temple_sewer` (climbable both ways). Replaces the gatehouse well.
  - Maze false door (T3 3): one-way drop into `temple_sewer`. Replaces the maze and pyramid wells.
  - Dais hall Keeper's stair -> `temple_palace_stair` -> `temple_ritual`.
  - Sewer source grating (T2 7) <-> `temple_ritual` from below: barred, Tier III; opens on warm water only.
  - `temple_ritual` Drowned Deep (T5 6) -> `temple_deep` -> Eye (swim out; exit to overworld cenote).
- Old links dropped: court east door to the palace (the palace is behind the pyramid), pyramid-top well, gatehouse well, palace stair-to-sewer.

## Three settings (per area: combat, sneaking, talking; allies and standing)
Faction `suracayl` -> `ntaba` (AUDIT). Standing rises with: seal the breach, hold the wall, bring salt or steel, leave the dais empty, let the dead go to the Mother. Never burn or carry off a body.

| Area | Combat | Sneaking | Talking | Allies, standing |
|---|---|---|---|---|
| T1 | Wall-top defence, raiders at the breach; Thaarnou beaten at the breach | Walk the corners between watch-posts; read the Long Stone's shadow for the guard change | Council, Tuku's fire, Iisa, Thaarnou (water-rights) | Ntaba; Iisa's band; Thaarnou's band (arm him: standing collapses) |
| T1w | Hold the wall against a raid | Cross the walk unseen at the shift | Walk the wall or stand a clutch on it: the vote | the clutches |
| T2 | Crawlers, diggers on the walkways | Planks are the only way; crawlers hunt vibration: step light | Tuku or Nyumbe tell where the sluice-room is | Ntaba; Thaarnou (his diggers can be bought off) |
| T3 | Maze-lizards in narrow passages (long weapons cramp) | Traps, hidden routes; lizards hunt by sound only; walk between Statues on the breath | Allied: the clutch guides the party through; Listener teaches the breath-rhythm | Ntaba |
| T4 | Break Statues between breaths (hammers, picks; blades skid); Thaarnou's archers | Walk between Statues on the rhythm; Bellows Hall valve sleeps a wing | Iisa and the council: the climb with leave (her band guards the House) | Iisa's band (behind the council's back: lose the village) |
| T4p | Statues in the dais hall | Murals read unseen | Dais: leave it empty; the true name read aloud turns the Eater | Ntaba |
| T5k | one Statue | none needed | Standing high enough: Nyumbe leads below | Nyumbe |
| T5 | Break the Midwife between breaths in scalding water; or between feedings | Swim under the feeding noise; take the Eye as the hands open: standing Hated | Council gives the Eye for the oath (no king); Mazi teaches the Rite; Song Stone holds the Eater still | Mazi, Nyumbe |
| T5d | Eater in its own water: Tier III-IV, most parties lose | stay off wet stone; the Eater is blind | the Mother's name or the going-song | - |

## Reused
- Maps and tilesets: all nine places, `temple/` tileset, 64 px set (`docs/world/ART.md`). Green pocket and cenote: new tiles (white limestone walls over green water) per bible Art.
- Kept as is: court traps `S` and `D` (known to `ntaba`: they skip them), huts and props (`liz_*`), wall steps, plank bridges, constrictor and alligator as wildlife, sewer skinks as the youngest clutch's skirmishers, varanus as the eldest-clutch veterans (both only when Ntaba fight: standing lost or the trial).
- Dropped from data: gorilla pair (mammals live on Uvue, ruled 2026-11-29), `venril` on the throne with skeleton guards (no corpse here: bible "What is true"; `venril` stays in data for §7), `avatarOfFear` as the ritual boss (becomes the Eater), `ironGolem` servants, `koboldBand` servants, the skeleton `bones` encounter, upper palace.
- Reuse: the old "courtyard 1 about 4 encounters, open, spill and connect" rule: groups that notice join (already in `explore.js`).

## Monsters and NPCs
Target M = heroes for an even fight (`tools/tiers.js`; 1 tier-3, 2 tier-4, 3.5 tier-5, 6 epic). Proposed, unrun.

| Who | Id | Sprite (have / need) | Target M |
|---|---|---|---|
| Ntaba warrior (watch) | `ntabaWatch` (was `scaleward`) | have `lizardfolk-warrior`; recolor small brown, orange fan | 1 |
| Ntaba skirmisher (youngest clutch) | `suracaylSkink` renamed | have `lizardfolk-alt` | 0.6 |
| Ntaba veteran (eldest) | `suracaylVaranus` renamed | have `lizardfolk-varanus` | 1 |
| Villagers, Tuku, Ijuba, Nyumbe | NPC records | have `lizardfolk`, `lizardfolk-alt` recolors | - |
| Old Mazi (Speaker) | NPC | have `dread-shaman` (staff, elder) recolor pale gold; no new | - |
| Goblin raider, archer, digger | new `wastesGoblin*`; `goblinMiner` | have `goblin` (green) | 0.35-0.6 |
| Thaarnou | new `thaarnou` | have `goblin-warlord` | 2 |
| Old Iisa | NPC | have `goblin-shaman` | - |
| Blind crawler | new `blindCrawler` | have `lava-beetle` scaled, recolored white (stand-in) | 0.35 each, 4 a group |
| Maze-lizard | new `mazeLizard` | have `raptor` (walk, bite, death, idle done) | 0.6; big one on `basilisk` sheet 1.5 |
| Breathing Statue | new `breathingStatue` (clay, stone variants) | have `clay-golem`, `stone-golem` | 2 awake |
| The Midwife | new `midwife` | have `clay-golem` scaled 1.5, steam fx (stand-in; kneeling pose later) | 3.5 |
| The Eater | new `eater` | NEED 1: colossal blind white cave salamander, translucent, pink feathered gills; 160 px canvas, idle + death + one lunge | 6+ (epic) |
| Constrictor, alligator | `constrictor`, `alligator` | have | 1 |

Engine and data asks (flagged, not built):
- Breath: a world beat counter (vent surge every few beats); Statues are inert stone between breaths and act on every Nth (3rd now, every breath after the cold breach is sealed). A `breath` status on a monster, `pipeCut` flag removes the group.
- Scald: shallow water by the vent hurts per beat (terrain `scald`, like `lava`).
- Wall vote: a social encounter with clutches as speakers (talking track: `docs/world` has none yet).
- Stillable boss: the Eater yields to the name or the going-song as a social fight (talking track).

## Art (never create_character)
- New: the Eater only (sprite above). Animate only per `docs/guide/ANIMATION-LEDGER.md`; spend only in a set budget; the user may supply it (as with Raptor_Red).
- Recolors in `data/art.yaml`, no PixelLab: Ntaba brown/orange, white crawlers, pale-gold Mazi.
- Raptor needs nothing (done in the ledger).
- Tiles: limestone cenote walls over green water; sandstone court/pyramid already in `temple/`.
- Props: sand egg-nests, Long Stone with shadow lines, steam vents, the stone dragon skeleton under water, mural panels, sluice levers, fishing rafts (bible Art).

## Quests and flags
Holdovers rewritten from the bible (AUDIT): `temple_waters` (Drowned Banks, Ysa), `palace_throne` (Venril), `old_wound`. Ids provisional.

| Quest | Giver | Flags |
|---|---|---|
| The Cooling (replaces `temple_waters`) | Ijuba or Mazi | `ntaba_breach_sealed`, `ntaba_sluices_set` (sons / daughters / both), `ntaba_statues_wake_full` |
| The Raid | Tuku | `ntaba_raid_held` or `ntaba_raid_lost` |
| The Trial | the council | `ntaba_trial_walked`, `ntaba_clutch_named` |
| The Solstice | Iisa | `ntaba_iisa_climbed` (+ `_with_leave`) |
| The Stranger's Eye (Scale 4) | none; found | `ntaba_eye_given`, `ntaba_eye_stolen`, `ntaba_eye_forced` |
| The Rite of Rest | Mazi | `ntaba_clutchsongs_learned`, `ntaba_rite_learned`, `ntaba_vow_sworn` |
| Murals (epic tie) | - | `read_palace_frieze` becomes `ntaba_murals_read`; `ntaba_name_read`; `ntaba_dais_empty` |
| Defence of the murals (Tier III revisit) | Ring agents | `ntaba_murals_copied`, `ntaba_palace_defended` |

- `ntaba_eater_dead` closes the Rite and the village's trust; opens the Patient's missionary a year on.
- Standing: faction `ntaba`; `ntaba_hated` after the Eye is stolen or a body is burned.
- 2026-12-12: `palace_throne` and `old_wound` retired (Ysa's four topics too; flags `venril_dead`, `avatar_dead` had no setter). Lore notes keep their flags.
- `old_wound` (epic): `avatar_dead` goes (the Avatar is gone); `read_palace_frieze` maps to the mural gallery; epic itself is rewritten from the bible's epics, not here.
- Ties to carry: Ngoumigami library (the route: envoy dispatches), Nsouga (way in), Ibrati tomb (Lodge muster), Ingouma Wall of Names and Shegambea's roll (names for the Rite).

## Sims: tiers.js --enc, crawl.js, pace.js (≈ a day an area)
- `node tools/tiers.js suracaylSkink suracaylVaranus breathingStatue midwife eater thaarnou mazeLizard blindCrawler wastesGoblin --n 24`
- `node tools/tiers.js --enc temple_court/raid --enc temple_maze/statues --enc temple_court2/top --enc temple_ritual/midwife --enc temple_ritual/eater --heroes 2,3,4`
- Raid: sweep the wall-top defence at 3 heroes: `node sim/crawl.js temple_court --party 3 --n 30 --metrics`
- Crawl each: `node sim/crawl.js temple_sewer temple_maze temple_court2 temple_palace temple_ritual --party 3 --n 30 --metrics`; chain: `--campaign` in tier order.
- Breath: `node sim/crawl.js temple_maze --set breath.every=3` vs `=1` (the cold-breach revisit: "hard Tier II").
- Pace: `node tools/pace.js temple_court temple_wall temple_sewer temple_maze temple_court2 temple_palace temple_palace_stair temple_ritual temple_deep` (last prototype: 1013 steps, sim/FINDINGS.md).
- Checks after maps: `node tools/walls.js`, `node tools/diagonals.js`, `node tools/joins.js`, `node tools/validate.js`.

## Checklist
- [x] maps (T1, T5d) - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [x] screenshots - [ ] user played

## Built (2026-12-05)
| Area | Place | What |
|---|---|---|
| T1, T1w | layout site `temple` (stamp 60 × 46, bz_6_5) | walled court (sandstone `◰`), pyramid great stair `а`, maze gate `б`, sewer grate `в`, Long Stone, Listener's niche, water-door, six clutch-houses, two cold pools with nests, gardens, Tuku's fire, watch-posts (docile), villagers, the breach (sapling trap `ж`), south gate (flagstone `ц`), the Mother's Eye (water stair `х` <-> T5d, alligators), Thaarnou's camp, Iisa on the trail. Wall-tops not walkable (no raised layer) |
| T2 | `temple_sewer` (map kept) | grate `G` <-> court; outfall `O` -> Eye; blind crawlers; Thaarnou's diggers (`goblinMiner`, peace `thaarnou_water`); youngest clutch (docile); source grating note |
| T3 | `temple_maze` (map kept) | gate `N` <-> court; maze-lizards (`raptor`); youngest clutch (docile); Statue Gallery (1 Statue) |
| T4 | `temple_court2` (map kept) | great stair `G` <-> court; causeway `P` <-> palace; eldest (docile); a Statue on the second tier; Thaarnou's archers on the third tier and the summit; pyramid well dropped |
| T4p | `temple_palace` (map kept) | causeway `W`; the Empty Seat; the dais note (`ntaba_name_read`, the diadem); murals (`read_palace_frieze`); 1 Statue; Venril, skeleton dropped |
| T4u | `temple_palace_up` | dropped |
| T5k | `temple_palace_stair` ("The Keeper's Stair", map kept) | Nyumbe; 1 Statue (peace `nyumbe_leads`) |
| T5 | `temple_ritual` (map kept) | the Midwife (`midwife`; `midwife_broken`), the Midwife's hands note (the Eye), feeding channel `E` -> T5d; Avatar dropped |
| T5d | `temple_deep` 36 × 16, new | the Eater (peace `eater_stilled`; `ntaba_eater_dead`), crawlers, stone ribs, tally marks, a shed tooth (`eater_tooth`); swim out `X` -> the Eye |

Departures: site moved [-92.5, -8.5] -> [-90.0, -9.77] so the court lies in one place, not across two place edges.
Interior maps kept as drawn (bible layouts and sizes not matched); `temple_court`, `temple_wall` dropped (T1 on the
surface). Faction `suracayl` -> `ntaba` (neutral, start 0); new `thaarnou_band`, `iisa_band`. NPCs: Old Mazi, Ijuba,
Nyumbe, Tuku, villagers, Thaarnou, Old Iisa. Monsters: `breathingStatue`, `midwife`, `eater`, `blindCrawler`.
Not built: breath (Statues always awake; one per group until it is), scald, the wall vote, the stillable Eater
(`eater_stilled` set by nothing), the Eye item, the Rite, quests (The Cooling etc.; `temple_waters`, `palace_throne`
holdovers kept), the green pocket's jungle, raised wall-tops, sealing the breach, Iisa's climb.

## Rulings (the user, 2026-12-05: all defaults)
1. T1 on the surface or behind a door? The rule says a village is walked on the overworld. Rec: door map as OVERWORLD §7 now says (T1 is a dungeon area with 4 encounters, Tier I; the stamp draws the pyramid and wall on the overworld as landmark). If surface: T1 rows become a stamp and `temple_wall` joins it as raised wall tiles. Lead (2026-11-30): CLAUDE.md rules a settlement or ruin built on the surface, walked on the overworld, or underground behind an entrance; a village on a door map breaks it. Default: surface parts on the overworld (stamp/overlay), only underground parts behind doors.
2. Wall-top as its own place (archive option A) or a raised layer (B)? Rec: A until archers on the wall matter.
3. Ntaba neutral by default; hostile only after standing falls. Rec: yes; the village is the setting for talkers, not a mob.
4. Breath as an engine rule (beat counter, Statues inert between). Rec: build it; the alternative (a `pipeCut` flag only) loses the sneaking route.
5. Eater: killable (M 6+) and stillable. Rec: both, the Plague tie needs the kill.
6. Palace upper floor dropped; bible has no second floor. Rec: drop.
7. `temple_deep` as a new place, not part of `temple_ritual`. Rec: new; the swim-out is a second exit.
8. Stranger's Eye item and Scale 4: does an item record exist? Unsure: no Scale item in `data/items.yaml` or `docs/magic/`. Ask the magic and items track.
9. Rite of Rest as a feat chain: needs a magic-track plan (`docs/magic/`). Rec: schedule with the magic track before building T5.
10. Old Wound epic: which places keep its flags? Rec: rewrite the epic from the bible's epics; this plan only moves `read_palace_frieze`.
11. The Mother's Eye alligators and a swim route need terrain `deep water` on the overworld; confirm 3.2 cenote tile (`like: forest`) can carry it.
12. Maze: keep the user's raptors (2026-10-28) as maze-lizards? Rec: yes, `raptor` art is done and the sims found it weak (0.03 dead): give it numbers (4 to 6) and a chase rule rather than HP.
