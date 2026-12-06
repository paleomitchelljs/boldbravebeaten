# Ihizingo (the Crown)
Status: ruled 2026-12-05 (defaults); built 2026-12-05 (branch `ihizingo`). Was: draft (2026-11-30). Bible: `dungeons_road_wastes.md` "Ihizingo "Crown"" (the eleven nights, areas C1-C2, cast, Dexenga's story, Allies, Three ways through, Ties, Revisits, Art).

Tier I-II. Door: trail to bz_4_2 [3,61] (OVERWORLD §7); layout stamp `ihizingo` at -107.25,-2.25 (trench rings, `H` = trench going down). Open land L2, area 1 L2 (§6, gap 0). Nearest start Iitanii (d 1). Per CLAUDE.md: the Lines, Little Crown and the hill are walked on the overworld (overlays on the slot); only holes in the ground are door maps.

## Areas
Footprints in squares as written in the bible (unsure they fit the 64 slot; Ruling 7). Levels: I 1-3, II 4-5.

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| C1. The Lines | I (L2-3) | 90 × 60 | `ih_lines` overlay on the slot; trench rings drawn round the `H` stamp | new | skeletons of the night's sack, King Thaada's goblins, Free Lizard patrols, Pickers' crews | a night of the replay in the trenches |
| C1a. Little Crown | I hub | ~16 × 10 (hamlet on the north spur) | `little_crown` walked settlement (kit `lizard`) | new | Captain Muriro's garrison, Old Idu, bounty board | Idu's count: "tonight is the ... night" |
| C1b. Snake mines | I (L3) | 36 × 28 | `ih_mines` door map (C1 4, mouth in the south trench) | new | Thaada, six guards, goblins; night 4 snake-folk engineer ghosts | the king's toll; the tunnels that run under the hill |
| C2. The Crown (hill) | II (L4-5) | 60 × 60 | `ih_crown` overlay: citadel terraces, drawn over the stamp | new | siege ghosts of the night, Marshal Dexenga, plague-pit dead (sealed) | the Sun Gate |
| C2a. Children's stair | II (L4) | ~30 × 12 | `ih_culvert` door map (C2 6), open only night 9 | new | ghost-boats at the harbour end; nothing hostile on the stair | the climb up behind the Sun Gate |
| C2b. Pickers' great dig | II-III | not sized | `ih_dig` | **deferred** (bible Revisits) | - | stub the shaft only |

5 areas planned (one hub), 1 deferred. Nothing exists in the repo for Ihizingo; all new.

## Entrances and links
| From | To | How |
|---|---|---|
| Trail (south road from Insoma / Inggomi) | C1 | bz_4_2 [3,61]; the road C1 7 |
| C1 | C1a | north spur, walk; peace inside the stake-line |
| C1 snake mouth (C1 4) | C1b | stairs down; C1b also surfaces inside the Crown on night 4 (sap-tunnel to terrace 3) |
| C1 breach-gap (C1 3) | C2 | the road to the Sun Gate (C2 1); the gate itself is the lock |
| C2 6 | C2a | culvert stair; opens only on the ninth night; the harbour end (C2 7) is reached from the shore |
| C2 8 | C2b | deferred shaft, stub |
| Inggomi `I2` Stone Wall | C2 1 | not a map link: the ninth-sack stone carried here (flag `ninth_stone_taken`, see Quests) |

## The eleven nights (clock)
Ghosts of one sack replay per night, in fixed order; what was open is open. Bible fixes five: 1 first sack (west ramp), 4 snake sack (mines), 7 elf sack (walls deadly, nothing open), 9 ninth (harbour culvert), 11 last (palace stair, burning). Others: GM fills. Plan: night index = world day mod 11 (+1); Old Idu announces it; resting in Little Crown advances a day. Six unfilled nights reuse a generic "restless sack" encounter set (Ruling 1).

| Night | Ghosts | Open | Effect on the Lines / hill |
|---|---|---|---|
| 1 | lizardfolk spearmen | west ramp (C1 2) | ramp passable; spear rows in the trench |
| 4 | snake-folk engineers | snake mines to the hill | mines run under C2; Thaada's goblins flee into them |
| 7 | elven archers on the walls | nothing | inner wall deadly; do not cross the breach-gap |
| 9 | everyone against the Sun Gate | harbour culvert | `ih_culvert` open; Dexenga fights at the gate |
| 11 | human knights | palace stair, burning | palace (C2 4) reachable, fire hazard |
| other 6 | restless sack | nothing special | generic skeleton and ghost patrols |

## Three settings
Standing: Free Lizards (Little Crown; bounties on goblin ears, patrols), the Pickers (Ketta; shares in the dig), King Thaada (a real crown from the palace makes him a duke), the ghosts (each night laid by a deed tied to its sack; all eleven lays the hill quiet).

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| C1 | Classic first dungeon: skeleton squads in trench cuts (armor and maces; ghosts take little from steel unless the weapon is from their own sack's layer: dig for arms), goblin patrols, Free Lizard patrols are allies | Pick the night; trench lines give cover, ghosts of a sack notice only those who cross their line | Muriro's bounty board; Ketta buys anything and passes you through the Pickers' camp; Idu tells the night |
| C1a | None: peace inside the stakes | Bounty board and gossip; the Pickers' fence | Rest, count, Muriro's safe bed at standing |
| C1b | Goblins in narrow galleries, six guards round Thaada: armor wins, archers lose in the tunnels | Slip past the toll when the guards sleep; the sap tunnels reach the hill | Pay "the king's toll" (gold); bring a crown for a dukedom and a free pass; Thaada vain, bribeable by title |
| C2 | Dexenga is a Tier II boss with a ghost-guard: fight at the gate on any night but 9 (ghosts only; they rise again each dusk); night 7 is suicide | Night 9: culvert to the children's stair, up behind the Sun Gate; sap tunnel on night 4 | Dexenga speaks to anyone who does not try the gate; the ninth-sack stone from Inggomi opens it and she rests (flag `dexenga_laid`) |
| C2a | none: ghost-boats at the harbour end, avoid or pass | the intended sneak | the children's names (from the Inggomi stone) calm the boats |

Ways through: C1 fight the lines / pick the night / Idu and Ketta. C1b toll or dukedom / sleeping guards / fight. C2 gate boss fight / night 9 culvert / the stone.

## Reused
Nothing built. Reusable by id: skeletons (`skeleton`, `skeletonSquad`), `ghost`, goblins (`goblin`, `goblinWarrior`, `goblinChampion`, `goblinShaman`, `goblinKing`), art `skeleton-lizard`, `lizardfolk-warrior`, `goblin-king`, `bone-wraith`, `spectre`. Templates `bandit`, `militia` for the Pickers' toughs and patrols. Factions: none for Free Lizards, Pickers, Thaada's goblins (Ruling 5).

## Monsters and NPCs
M: tier 1 .35, 2 .6, 3 1, 4 2 (`tools/tiers.js`). Targets, not measured.

| Who | Id | Sprite (have / need) | Target M |
|---|---|---|---|
| Trench skeleton | `skeleton`, `skeletonSquad` | have `skeleton`; snake-sack: `skeleton` tint | 0.6 / 1 squad |
| Siege ghost | `ghost` (L3) | have `bone-wraith` tint | 0.6; avoidable |
| Lizard/spear ghost | `ghost` reskin | have `skeleton-lizard` tinted or `bone-wraith` | 0.6 |
| Goblin patrol, miners | `goblin`, `goblinWarrior`, `goblinMiner` | have | 0.35-0.6 |
| King Thaada, six guards | `goblinChampion` (data id `thaada`) + 6 `goblinWarrior` | have `goblin-king` (tin crown: tint) | boss 1 with guards |
| Marshal Dexenga | `dexenga` (data, ghost tier II) | need: froglok marshal in bronze scale, broken gate-bar. Stand-in `bone-wraith` tinted bronze | 2 |
| Ketta "Spade" Imra | NPC | need: muddy human woman, spade. Stand-in `thief`/`rogue` kind | n/a |
| Muriro (Free Lizard captain), garrison | NPC, `militia` reskin | have `lizardfolk-warrior` | n/a |
| Old Idu | NPC | have `froglok` | n/a |

Sprite needs: 2 (Dexenga, Ketta), each with a stand-in; none created now (budget spent).

## Art (never create_character)
Tileset: new froglok ruin tileset (shared with Inggomi; stand-in `orc_mine` stone + `w1` marsh and reeds) and trench/earth rampart tiles (stand-in: ruinwall + rubble props on marsh). Props wanted, stand-ins in brackets: siege ladders [column], gate-bars [rubble], sap timbers [barrel], ghost-boats [wreck], burnt regalia crown [chest], bounty board [sign]. No animation.

## Quests and flags
Proposed flags: `crown_night_laid_<n>` (1-11, or one counter `crown_nights_laid`), `crown_quiet` (all eleven), `dexenga_laid`, `ninth_stone_taken` (set in Inggomi, read here), `thaada_duke`, `crown_dug` (deferred). Quests, one line: "Goblin ears" (bounty, Muriro); "The count" (lay a night by its deed, Idu); "A real crown" (palace regalia to Thaada; its empty scale-socket and ledger line also feeds the First Slain's lost scales lead: lead flag `crown_ledger_read`); "Ketta's shares" (dig guard). Free Lizards' Rising versus Iihiomong's claim meet at Little Crown (revisit: if Little Crown falls, bounties stop).

## Sims: tiers.js --enc, crawl.js, pace.js (about a day an area)
```
node tools/tiers.js skeleton goblin goblinWarrior goblinChampion ghost dexenga --n 24
node tools/tiers.js --enc ih_lines/<skeleton squad> --enc ih_lines/<goblin patrol> --enc ih_mines/<guards> --enc ih_mines/<thaada> --enc ih_crown/<gate>
node sim/crawl.js ih_lines ih_mines ih_crown --n 30 --party 3 --metrics
node tools/pace.js ih_lines ; node tools/pace.js ih_mines ; node tools/pace.js ih_crown
```
Targets: party of 3 at L2 clears C1 and the mines with one rest; the gate fight at L4-5; ghosts excluded from the crawl except as scripted gate-guard. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps (overlay, C1b, C2a) - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-05)
| Area | Place | What |
|---|---|---|
| C1, C1a, C2 | layout site `ihizingo`, one 40 × 38 stamp (bz_4_2, south edge in bz_5_2) | Little Crown as marks (Muriro, Old Idu `idu_count`, bounty board, garrison docile); two trench rings and rampart; west ramp (one skeleton), breach-gap, east trenches (drowned dead), Pickers' camp (Ketta, `pickers_met`), Thaada's toll party (peace `thaada_toll_paid`), sea SE; the Crown: 2-thick walls, four terraces, Sun Gate (Dexenga + ghost-guard, docile, parley; flag `dexenga_laid`), Terrace of Eleven Cities, market (ghosts, docile), palace (`crown_regalia_seen`), plague pits (sealed note), dig (stub note) |
| C1b | `ih_mines` 30 × 20, new | Thaada (throne docile, parley; toll 5 gold), toll and warren goblins, a snake-folk engineer ghost (docile), sighting-glass (`snake_glass_found`), the sap under the hill (blocked) |
| C2a | `ih_culvert` 24 × 10, new | the children's scratches (`children_escaped_seen`); open every night (no clock yet) |
| C2b | not built | stub note at the dig (Ruling 8) |

NPCs: `dexenga`, `thaada`, `ketta`, `muriro`, `old_idu`. Dexenga's "children" topic needs `children_escaped_seen`,
sets `dexenga_told`.
Departures: site moved east from -107.25 to -105.9 (bz_4_1 does not exist; the stamp must start in bz_4_2 and stop short of Iitanii's plan);
Lines scaled to 40 × 38 (Ruling 7); trenches walkable mud, not cuts; Little Crown marks, not a `lizard` kit cluster
(Ruling 4: later with citygen); ghosts docile where steel cannot hurt them (layer weapons not built, Ruling 2).
Not built: the nights clock (Ruling 1), layer weapons, Dexenga's stone, the twelfth night.

## Rulings (the user, 2026-12-05: all defaults)
1. Nights: clock = world day mod 11, five authored plus six generic. Recommend yes; authoring the other six later, one deed each.
2. Ghost counters. Steel passes through ghosts except "weapons from their own sack's layer". Recommend: a dug-up weapon (found in the trench cuts, one set per sack) counts as the counter; layered loot table. Else no counter forced since ghosts avoidable.
3. Dexenga's gate fight: allowed (boss, Tier II) with her rising each dusk, or no fight (talk, night 9 only)? Recommend allowed; killing her costs `dexenga_laid` and the stone route stays shut.
4. Hub: Little Crown as a walked cluster `little_crown` (kit `lizard`). Recommend yes, small (16 wide).
5. Factions: new `free_lizards` (shared with `karvar_cellars.md` Ruling 2), `pickers`, `thaada_goblins`? Recommend `free_lizards` shared; Pickers and Thaada as standing-only flags, no factions.
6. Palace stair and the regalia ledger line: the lost-scales lead. Recommend a single readable item and a flag; no plot paste in code.
7. Footprint: 90 × 60 and 60 × 60 against a 64 slot. Recommend scale the Lines to fit the slot (trench rings tighter); the hill an overlay on the stamp.
8. C2b dig: deferred, stub shaft only. Recommend yes.
