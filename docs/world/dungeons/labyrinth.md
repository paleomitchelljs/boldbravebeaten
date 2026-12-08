# Labyrinth
Status: ruled 2026-12-05 (defaults); areas 1-2 built 2026-12-05 (branch `labyrinth`); 3-4 built 2026-12-07. Was: draft (2026-11-30). Bible: `notes/bible/drafts/dungeons_highlands.md` "The Labyrinth" (The place, History, The minotaurs, The Mother, The court, Areas 1-4, The choice at the Centre, Allies, Three ways through, Ties, Revisits, Art); `dungeon_ingouma.md` "Ties". Cited, not pasted.

Tier II-IV. Door: bz_4_9 [51,45] by trail; site [32,28] (OVERWORLD §2, §7, D7). Open land L3; area 1 L4 (§6, gap +1). Distinct from "The Maze" (`temple_maze`, lost temple T3; AUDIT D9): different people, place, tier. Walked on the overworld (CLAUDE.md): area 1 stands on the shore and massif foot, so it is an overlay on the slot; 2-4 lie in and under the granite behind the Horn Gate and are doors.

## Areas
Footprints are the bible's, in squares (unsure they fit the slot: Ruling 8). Levels: §6 (I 1-3, II 4-5, III 6-7, IV 8-10).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. King-Town and the Outer Ring | II (L4-5) | 80 × 60 | `labyrinth` overlay on the slot (ruins, Tithe Stair, open maze, howl-stones) | new overlay; id `labyrinth` reused (Ruling 1) | Herd sentinels and raiders, griffons, goblin scavengers, froglok mourners | Herd raid on the ruins with pilgrims in it; reading the howl-stones; the Gate's challenge |
| 2. The Horn-Halls | III (L6-7) | 80 × 80 | `lab_halls` (door: Horn Gate / inner passage) | new | the Thread (Mira), the Herd (Masha-Dzenga, ~300), the Calf-Hall (Ijucha, a dozen) | the Asking before the Compact stone; the Horn-Duel; the Breathing Walls |
| 3. The Centre | IV (L8-9) | 50 × 50 | `lab_centre` (door: `C` way down) | new | Umuze, the Mother of Horns; captives in the pens | the bargain; the Making; the fight |
| 4. The Tithe Road | IV (L8-9) | 90 × 30 | `lab_road` (door: under-stair behind the pool) | new | Patient diggers (2 necromancers), Quxamba's ghouls, a waiting-room ghost, eels | the Last Door and the Gnaw |

4 areas, all new. Reused: generator `tools/labyrinth.js` (lays out the Breathing mazes and the Outer Ring rows; hand-edit after, per its header); tilesets `temple/` (maze), `highland/`, `w1/`; the Ingouma froglok kit (`ART.md` 11) for King-Town. The old gorge entrance (`outdoors.yaml` `entry_labyrinth`, "a stair cut down into red rock") leaves the gorge (D7) and becomes the Horn Gate. `temple_maze` is not touched.

Sub-areas (bible keys). 1: mourners' shrine, Tithe Stair, Horn Gate, howl-stones, broken wall, griffon roost, twelfth foundation. 2: Calf-Hall, Hall of First Things, Herd's yard, Thread-Keeper's well, west and east Breathing mazes, Compact stone, calf-ways, ossuary; `C` down. 3: Mother, Making-pool, tithe pens, under-stair; the Compact ring. 4: children's marks, flooded stretch, ghoul-tunnel mouth, diggers' camp, bone-shrine, waiting-room; the Last Door `D`, the Gnaw `G`.

## Entrances and links
| From | To | How |
|---|---|---|
| trail (bz_4_9 [51,45]) | 1 | shore landing `S` on the Eyenome (Wet Road: `chejeumu.md`, `drowned_ingouma.md`) |
| 1 (broken wall) | 2 | breach into the Outer Ring's inner passage; goblins' road |
| 1 (Horn Gate) | 2 | by the Thread (right answer) or the howl-stone map; "Nobody" is wrong |
| 2 `C` | 3 | the way down, behind the Breathing mazes |
| 3 under-stair | 4 | behind the Making-pool |
| 4 `D` Last Door | `ingouma_throne` | stone and iron, sealed with the Compact mark; opens from either side, not for the cursed. Shared with `drowned_ingouma.md` |
| 4 `G` the Gnaw | `ingouma_throne` | narrow ghoul-tunnel round the door from Ingouma's undercroft; comes up under the waiting-room floor; small folk and ghouls only |
| 2 ossuary | 4 | ghoul-tunnel (secret) from Quxamba's diggers |
| 2 calf-ways | 3 | low passages, small folk only |
| 3 | Karvar | Ijucha's daughter lives in Karvar (`karvar_cellars.md`); a talk link, not a map link |

The Tithe Road is two days in the dark (bible). Plan: two maps (north end, south end) and a travel screen between (Ruling 6).

## Three settings
Standing: the Thread, the Herd, the Calf-Hall (`mino_thread`, `mino_herd`, `mino_calf`; Ruling 9). Gained by deeds the bible lists (Allies): learn the song, carry news, return first-life tokens (Thread); win the Horn-Duel or out-argue Masha-Dzenga (Herd); carry messages, bring Ijucha's daughter (Calf-Hall). The Mother is by bargain only. A froglok in the party follows the 1600 Batrachian (talk bonus, no gate).

Combat note: a minotaur's charge needs run-up (bible); in passages two to three squares wide it has none. The maze favours a plate line that picks ground; hard counter for light armor (Ruling 4).

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | Sentinels on the walls, raiders in the ruins. Fight at the Stair mouth, not the open ring. Griffon roost fight | Howl-stones map the ring: learn pitch, route round sentinels. The broken wall. Mourners and pilgrims are cover | The Gate: "the Thread" passes. Mourners' families: return grave-goods for standing. The old woman's lost grandson (a Calf-Hall man). Goblin scavengers sell the breach |
| 2 | The Herd's yard (300): do not. Horn-Duel with Masha-Dzenga alone is the fight. Patrols cross the east maze between breaths | Breathing Walls swing each Mother's breath (beat count; reuse the temple maze `breath` clock, `lost_temple.md`): count and pass dry-shod. Calf-ways (small folk). Ossuary tunnel | The Asking: a guest by the Thread argues before the Compact stone; both halls hear. Three dawns at Mira's well teach the Thread. Calf-Hall errands. Masha-Dzenga respects strength or a better law |
| 3 | Mother cannot cross the Compact ring; voice and horns can. A long fight; killing her turns the Herd unless the Thread consented | Reach the Centre with no fight (calf-ways). Free captives from the pens (breaks the Compact: loud) | She talks first, always. Bargain (say what, say what you give), the boon, the Willing Tithe |
| 4 | Diggers' camp: ghouls and 2 necromancers; eels in the flooded stretch (waist, then neck deep) | The Gnaw (small folk); the ghost wakes the others if loud | The ghost; the children's marks (name returned); the diggers' signed orders (evidence for Ingouma and Ixiu) |

Ways through (all three per area): 1 fight at the Stair / howl-stone map and breach / the Gate answer and the mourners. 2 Horn-Duel / Breathing Walls and calf-ways / the Asking. 3 the fight / calf-ways to the pool, the Gnaw out / the bargain. 4 diggers / the Gnaw / the ghost and the Last Door.

## The choice at the Centre (bible)
Kill her; keep the Compact; the Willing Tithe (the talker's ending: the Herd talked and fought into it, someone sends the willing; Lantern Order vs Patient); a boon (remake one thing for something loved, given willingly: Ijucha home to Karvar as a man, or a party member becomes a minotaur). Not built now: the Making as a party outcome, the Plague arc, the Umuze-death cascade (Quxamba's curse breaking). Stub the flags.

## Reused
- `tools/labyrinth.js`: seeds and rows for the Breathing mazes (`--wide 3`, as the temple maze) and the Outer Ring. Output is hand-edited map data.
- `temple_maze` stays the lost temple's; no shared map.
- Tilesets: `temple/` (walls, floors), `highland/`, `w1/`. New (bible Art): reed-stone domed ruins collapsed, the Centre's horn-and-rock walls, a milk-white pool.
- Monsters kept (AUDIT): `minotaur`, `minotaurLord` (both tier 4). Griffon art exists.
- Flags: none exist for the labyrinth.

## Monsters and NPCs
M = heroes for an even fight (`tools/tiers.js`: tier 1 .35, 2 .6, 3 1, 4 2, 5 3.5, 6 epic). Targets, not measured. "data" = new `monsters.yaml` entry on existing art. Stock `minotaur` is tier 4 (M 2): too hard for Tier II-III areas, so lighter variants.

| Who | Id | Sprite (have / need: one line) | Target M |
|---|---|---|---|
| Herd sentinel | `minotaurSentinel` (data) | have `minotaur`, spear, scale 1.15 | 0.6 |
| Herd raider | `minotaurRaider` (data) | have `minotaur`, iron horn-caps (tint) | 1 |
| Herd champion | `minotaur` | have | 2 |
| Calf (newly made) | `minotaurCalf` (data) | have `minotaur` scale 1.0, lighter tint | 0.6 |
| Masha-Dzenga | `minotaurLord` recast | have `minotaur-axe` / `minotaur-large`. Need (optional): black scarred hide, iron-capped horns. Stand-in: `minotaur-axe` | 2 |
| Mira, Ijucha | NPCs | have `minotaur` tints. Need (optional): blind grey matriarch, reed-braided horns; young bull, brass ear-ring and sash (ring is note text) | n/a |
| Umuze | `umuze` (data, boss) | have `hag` scaled up, immobile. Need (optional): colossal hag rooted in rock, crown of horns | 3.5 |
| Griffon | `griffon` (data) | have `griffon` | 1 |
| Goblin scavenger | `goblin` | have | 0.35 |
| Patient necromancer | `patientDigger` (data) | have `goblin-shaman`/orc shaman stand-in, robe tint (unsure which robe the Patient use elsewhere) | 1 |
| Ghoul | `frogGhoul` (shared with Ingouma) | have `froglok-zombie` | 0.6 |
| Giant eel | `giantEel` (shared) | have `alligator` tint | 0.6 |
| Waiting-room ghost | NPC | have `ghost`, small, tinted | n/a |
| Mourners, pilgrims | NPCs | have `froglok` | n/a |

Sprite needs: 0 blocking, 3 optional (Masha-Dzenga, Mira/Ijucha, Umuze), each with a stand-in. No animation beyond sheets.

## Art (never create_character)
Props wanted, stand-in in brackets: howl-stones [standing_stone], reed dolls [note text], Tithe Stair worn steps [stairs], Horn Gate [gate], Compact stone [standing_stone], Compact ring [floor trim], first-life tokens on shelves [rack], Making-pool [fountain, milk tint], tithe pens [fence], Last Door [gate]. Breathing Walls: wall objects on a beat clock (the temple maze mechanic). Children's names: note text.

## Quests and flags
Proposed flags: `lab_gate_passed`, `thread_learned`, `asking_made`, `horn_duel_won`, `calf_errands`, `ijucha_daughter`, `compact_broken`, `willing_tithe`, `umuze_bargain`, `umuze_dead`, `last_door_opened`, `gnaw_used`. Quests: "The taken" (1, the grandson), "Carry word home" (2), "Names on the wall" (4), "The Willing Tithe" (3). Factions: add `mino_thread`, `mino_herd`, `mino_calf`.

## Sims: tiers.js --enc, crawl.js, pace.js (≈ a day an area)
Once data exists (placeholders in angle brackets):
```
node tools/tiers.js minotaurSentinel minotaurRaider minotaur minotaurLord umuze --n 24
node tools/tiers.js --enc lab_halls/<duel> --enc lab_centre/<umuze> --enc lab_road/<diggers>
node sim/crawl.js lab_halls lab_centre lab_road --n 30 --party 3 --metrics
node sim/crawl.js lab_halls lab_centre lab_road --campaign --party 3
node tools/pace.js lab_halls
node tools/pace.js lab_centre
node tools/pace.js lab_road
```
Area 1 is an overlay: check by `--enc` and walking; sweep doors only (Ruling 7). Targets: 1 cleared at L4-5 with a rest; 2 reached by Thread or walls without a fight at L6; the Duel fair at L6-7 in plate; 3-4 at L8+, by bargain from L6. Sweep plate vs hide in 3-wide passages at `--party 3`. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps (overlay, halls, centre, road ends) - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-05; 3-4 2026-12-07)
Not built (3-4): the Making of captives, killing the Mother's effects (Quxamba's curse, the Herd), the boon itself, the Willing Tithe's Lantern/Patient fight, the travel screen, depth in the flooded stretch, the ghost waking sleepers.

| Area | Place | What |
|---|---|---|
| 1 | layout site `labyrinth` (bz_4_9/bz_4_10): bible grid at 2x, 78 × 36 (`@` walls) | mourners' shrine (old mourner, `mourner_grandson`), Tithe Stair, Horn Gate (2 sentinels, docile, peace `thread_named`), sentinels behind it, howl-stones (`howl_stones_learned`), broken wall (goblin scavengers), griffon roost (docile), twelfth foundation (`twelfth_foundation_seen`), shore landing, inner passage `Ի` -> halls |
| 2 | `lab_halls` 78 × 32, new (bible grid at 2x) | Calf-Hall (Ijucha, `lessa_named`), Hall of First Things, Herd's yard (Masha-Dzenga with minotaurLord, docile, parley), Mira at the well (`thread_named`), Compact stone (`compact_read`), west and east patrols (peace `thread_named`), ossuary, calf-ways, the Centre stair sealed |
| 3 | `lab_centre` 54 × 34 (bible grid 2x), door: `lab_halls` C (now a stair) | Herd at the stair foot (docile, parley Masha-Dzenga, peace `herd_asking_won` or `thread_named`; Masha's new `asking` topic needs `compact_read`); the Mother (Umuze: making, curse, willing tithe `willing_tithe`, boon `mother_boon_asked`); her horns (`motherOfHorns`, tier 6, docile, parley); Compact ring; Making-pool (`making_seen`); tithe pens (`tithe_pens_seen`); under-stair |
| 4 | `lab_road_n` 70 × 12, `lab_road_s` 68 × 12 (bible ends at 2x; the two days are one stair) | children's marks (`tithe_marks_read`); flooded stretch (eels); ghoul-tunnel mouth; diggers' camp (2 Patient necromancers, 2 ghouls), orders (`tithe_orders_seen`); bone-shrine (`bone_shrine_seen`); waiting-room ghost (`tithe_ghost_met`); the Last Door and the Gnaw, linked both ways with `ingouma_throne` |

New: factions `lab_herd`, `lab_thread`, `lab_calves` (Ruling 9); monsters `minotaurSentinel`, `minotaurRaider`
(Ruling 3); NPCs `mira`, `masha_dzenga`, `ijucha`, `lab_mourner`.
Departures: Breathing Walls drawn as walls (Ruling 5, no breath rule); doors added into the halls' corner rooms 8
and 9 (bible grid has none); the gorge entrance `entry_labyrinth` replaced by the overlay. Not built: charge rule,
the Asking, the Horn-Duel, the Centre, the Tithe Road.

## Rulings (the user, 2026-12-05: all defaults)
1. Ids. `labyrinth` is the gorge entrance today (D7 moves it). Recommend: overlay `labyrinth`, doors `lab_*`; "The Maze" stays the temple's.
2. Scope now. Recommend: plan all four, build 1-2 first, stub the Centre as a sealed door; 3-4 after Ingouma 3-4.
3. Minotaur tiers. Recommend: add Sentinel (M .6) and Raider (M 1); stock bull as Herd champion; Masha-Dzenga is `minotaurLord`.
4. Charge in passages. Recommend: PROVISIONAL rule that a charge needs N clear squares; passages 3 wide (`--wide 3`). Else tune stats only. Check `src/rules` first.
5. Breathing Walls. Recommend: reuse the temple maze `breath` clock, one swing per breath. If `src/game` has no wall-swing, stand-in: doors that toggle by beat plus patrols.
6. Tithe Road. Recommend: two end maps, travel screen between, one event (eels or ghouls); no 90 × 30 walk of two days.
7. Overlay area 1 has no `crawl.js` sweep. Recommend: accept doors only.
8. Footprints exceed the slot. Recommend: keep, overlays may cross slot edges (§1a); pace sim decides.
9. Factions. Recommend: three minotaur standings (their splits are the plot).
10. The Mother's ring. Recommend: Umuze immobile boss with reach and a ranged `voice` mind attack (PROVISIONAL); killing her needs the party inside the ring. Check boss immobility is expressible.
11. Willing Tithe and becoming a minotaur. Recommend: plan, do not build; the party-member change is a later ruling.
12. Karvar link. Recommend: Lessa as a Karvar citizen; no cellar change.
