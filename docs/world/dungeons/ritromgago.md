# Ritromgago
Status: ruled 2026-12-05 (defaults); built 2026-12-07. Was: draft (2026-11-30). Bible: `dungeons_dead.md` "Ritromgago" (areas 1-3, "The lock", "The Nine", "Jabiku", "Turning Jabiku", "Allies", "Three ways through", "Ties", "Revisits", "Art"); `dungeons_road_wastes.md` "Smaller perils" (salt caves); `cities_north.md` Numbagagu (Tier II escort lead). Dates: none used (the bible gives the slaying two years: `ibrati_tomb.md` Ruling 6).

Tier II-IV. Site: overlay on bz_2_7/bz_2_6, centre moved to [-81.8, 8.7] (was 9.8: the stamp would lie over the salt caves and Shezheua); road `numbagagu` (OVERWORLD §4, §7; upper shrine). Second way in: the salt caves' long gallery (`salt_caves.md` area 3, flag `salt_long_open`). Open land L2, area 1 L4 (gap +2: pilgrims and the Guard are the tell; a pilgrim road, not a wall). Jabiku joins after (§8, D8; `start.yaml` `jabiku`, `place: bz_2_7 [6,58]` (by the Old Workings head), `join: {flag: ritromgago_done}`).

Settlement rule (CLAUDE.md): the shrine and Tlumbemuzhe are an open-world cluster walked on the slot (overlay, no map); the dig and tomb lie underground behind surface mouths (Old Workings head, Drain mouth). No picture stands for the hill.

## Areas
Levels: §6 (II 4-5, III 6-7, IV 8-10). Footprints are the bible's (Ruling 5).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. Slaying Hill and Tlumbemuzhe | II (L4-5) | 84 × 60 | `rm_hill` overlay on bz_2_7 (salt pans, Field of Spears, `temple/` Spear House) | new | Shrine Guard (about 40; 6-8 placed), Rite pilgrims, Mourners, salt workers, Mujugazi riders, salt crabs, Assay changer, Quiet House | the Feast of the Spear riot (fight, stop, start); the strike |
| 1d. The Drain | II-III (L5) | 30 × 14 stub | `rm_drain` (door: Spear House north face) | new | seepage, a few salt-mummies, crabs | the way under the Guard; Luwofesho's bone-chip source |
| 2. Salt caves and the Dig | III (L6-7) | 70 × 60 | `rm_dig` (door: Old Workings head) | new | Jabiku, his dead diggers (Ama), kin salt-mummies, brine crawlers, a few hirelings, Counting House brother | the Kin Graves (diggers v kin in shifts); the Brine Sump sluice; Nzhola's Last Camp |
| 3. The Sealed Tomb | IV (L8) | 60 × 84 | `rm_tomb` (door: Nine-Lock Door) | new | the Nine (Old Fire speaks), brine wardens, the Remnant (no actor) | the Nine; the Dreaming Ledge; Wing Lake and the Hoard Floor |

4 areas (1d a stub). Nothing built; all new. The dragon skeleton is a prop of about 30 × 12 squares.

## Entrances and links
| From | To | How |
|---|---|---|
| `numbagagu` road | 1 | E road into Tlumbemuzhe; the hill rises where jungle meets salt |
| `shezheua` road (north), `mozhimonyo` road (west) | 1 | the hill's other road ends (bible map W/E/N) |
| 1 Old Workings head | 2 | stair down at the pans' edge; Sergeant Ngoro looks away for a price |
| 1 Drain mouth (hidden in the north face) | 1d -> 2 (kin graves end) | crawl; skips the Guard and the Counting House |
| `salt_caves` area 3 (long gallery) | 2 west end (Pillar Halls) | blocked until the fall is dug open: `salt_long_open` (Ruling 1). Tier III behind a Tier II stub: the dead diggers' shift-bell is the warning |
| 2 Kin Graves south end | 3 | the Nine-Lock Door: lockstone and the nine-turn order, or the name, or force (force floods the dig) |
| 3 | 2 | the stair; Wing Lake's brine channel joins the Sump |

## Three settings (per area; allies and standing)
Standing: Hegemony (`hegemony_court`; Shrine Guard), Dragon-Temple (`hegemony_temple`; Mourners), salt workers (group, standing only), Jabiku (`grave_cult`-adjacent), the Ring of Scale (Lumbe; hidden), the Assay (Odo Farzil; sells the way in; no faction). The Nine back anyone who keeps the bones here or ends them.

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | Feast riot (Rite v Mourners); Mujugazi riders on the open pans (fight at the Spear House steps, not the flats); crabs in the pools. Armor and a wall behind beat riders | Field of Spears at night (shafts crowd the sightlines); the Drain mouth; the Old Workings head unwatched at shift change | Pilgrim gossip; Mother Yozha shelters the party; Tenga's strike (win a wage: he stops selling his dead); Ngoro's bribe; Odo's auction; Quiet House (Enyo) |
| 1d | Mummies and crabs in a crawl: short weapons, armor | Wet salt carries sound: go slow | none |
| 2 | Dead diggers and kin mummies fight in shifts: let them, fight the winners. Ama and the diggers at Tier III; the Shrine Guard storm (if told) is a large allied fight. Salt-mummies hit hard and brittle: blunt, armor | Flood at the Sump (ends the dig); Nzhola's tunnel skips the Counting House; kin wake for diggers, not a quiet stranger | Ama: Tenga releases her. Jabiku: six roads. Azhela: bring Nzhola's body, she sings the raking song (the order). Brother Enyo: the Long Peace |
| 3 | The Nine return each dawn while the bones lie here; brine wardens. Tier IV: most parties lose a straight fight | Sleepers dream on the Ledge; wardens hold the floor, the Nine the niches | Speak a slayer's own name (Slaying Account, `ngoumigami.md`): stays that hand a beat and opens talk; Old Fire speaks for them. The name spoken opens the door and the Remnant answers |

Ways through: 1 fight the riot / Drain / bribe and talk. 2 let the dead fight / Sump or Nzhola's tunnel / Jabiku. 3 break the door (costs the dig) / picked locks (stone and song) / the name or the Nine.

## The lock
Needs the lockstone and the nine turns in order. The Assay holds the stone (auction at Tlumbemuzhe against Jabiku's and the Ring's bids; stealing it is another dungeon's work). The order: the Slaying Account (Ngoumigami area 3), or the raking song (nine verses; every salt worker sings it; Azhela explains it; Jabiku hums it), or the door's carvings (readable with the slayers' names). The name spoken at the door opens it alone. Force: Tier IV, floods the dig, wakes all nine. Three keys, three settings; none needs all three.

## Jabiku (`ritromgago_done`)
He joins after the dig is resolved, not the tomb. Dialogue sets `ritromgago_done` when Jabiku is alive and no longer digging for Venril:

| Road (bible) | Result | Sets flag? |
|---|---|---|
| 1 carry Venril's answer | he sees what the raising means; he stops | yes |
| 2 Xalgoz's reading | keener; he tries the name himself (Tier IV set-piece at the door) | only if stopped there |
| 3 the Ring's offer | he leaves with the Ring | no |
| 4 Zhulu-Mazhaze takes him back | Temple word from Numbagagu | yes |
| 5 kill | no recruit | no |
| 6 leave him to dig | no recruit | no |

His recruit square: bz_2_7 [6,58], by the Old Workings head (done at build). Setters: `jabiku_dig` topics `answer` (`venril_answer_known`) and `temple` (`zhulu_takes_jabiku`); set by `venril_npc` `dragon` and `zhulu_mazhaze` `jabiku` (2026-12-12). His recruit level 1 vs the dig's L6-7: the gap every follower has; not planned here.

## Reused
Nothing built. Art: `jabiku`, `lizardfolk-warrior` (Guard), `lizardfolk-alt`/`-alt2` (pilgrims, salt workers), `lizardfolk-skeleton` (dead diggers), `mummy-lord` (the Nine), `stone-golem` tinted white (brine wardens), `Nagafen` skeleton art (the Remnant's dream), `froglok-zombie` tint (salt-mummy stand-in). Monsters: `mummy` (kin salt-mummy), `skeleton`, `stoneGolem`, `rustBeetle` (stand-in `brineCrawler`, shared with `salt_caves.md`), `militia` base (Guard), `bandit` base (riders). Tilesets: `temple/` (Spear House), `cinder/` recoloured grey-white (dig; same as salt caves), salt class (OVERWORLD §5) for the pans. Claw daggers sold to the Lodge: `ibrati_tomb.md`.

## Monsters and NPCs
Target M = heroes for an even fight (`tools/tiers.js`: 1 tier-3, 2 tier-4, 3.5 tier-5). Proposed, unrun.

| Who | Id | Sprite (have / need) | Target M |
|---|---|---|---|
| Shrine Guard | `shrineGuard` (`militia` base, `hegemony_court`) | have `lizardfolk-warrior` | 0.6 |
| Captain Thawazhome | NPC / duel | have `lizardfolk-knight` | 1 |
| Mujugazi rider | `mujugaziRider` (`bandit` base, on foot) | have `thief` | 0.6 |
| Salt crab | `saltCrab` (data, new) | need: giant salt crab. Stand-in `rustBeetle` art | 0.6 |
| Dead digger | `deadDigger` (`skeleton` base) | have `lizardfolk-skeleton` | 0.6 |
| Ama | mini-boss | have `lizardfolk-skeleton`, scaled | 1 |
| Kin salt-mummy | `saltMummy` (`mummy` base) | need: lizardfolk salt-mummy, white crystal crust. Stand-in `froglok-zombie` tint (as salt caves) | 1 |
| Brine crawler | `brineCrawler` (shared) | stand-in `rustBeetle` | 0.6 |
| Jabiku | NPC / optional fight (Life mage, drain) | have `jabiku` | 2 |
| The Nine | `slayerNine` (Old Fire a boss) | have `mummy-lord`, tinted | 1.5 each |
| Brine warden | `brineWarden` (`stoneGolem` base) | have `stone-golem` tint | 2 |

Sprite needs: 2 (salt crab, salt-mummy), stand-ins above. Props: dragon skeleton, Field of Spears, Nine-Lock Door. Named NPCs (Luwofesho, Yozha, Tenga, Azhela, Enyo, Odo, Ngoro, Lumbe) reuse lizardfolk, dragonborn and human art.

## Art (never create_character)
Tilesets: salt pans (OVERWORLD §5 `salt`), `temple/` Spear House, `cinder/` white for the dig, stand-in `orc_mine` for kin graves. Wanted new: rock-salt cavern. Props: spears with red cords [column], dragon skeleton [rubble, multi-tile], nine niches [arch], Nine-Lock Door [locked door], salt pillars, brine sluice, Counting House ledger [book]. `ART.md`: hill shrine (B, 10). No animation.

## Quests and flags
Proposed flags: `ritromgago_done` (the join), `salt_long_open` (shared), `rm_strike_won`, `rm_dig_flooded`, `rm_lockstone_bought`, `rm_door_open`, `rm_bones_fate` (taken, raised, kept, destroyed), `rm_nine_named`. Quests, one line: "Pilgrims to the shrine" (escort from Numbagagu, Tier II); "The salt workers' wage" (Tenga); "Nzhola's widow" (body back, the song); "The dig" (stop Jabiku: any of six roads).

## Sims: tiers.js --enc, crawl.js, pace.js
```
node tools/tiers.js shrineGuard mujugaziRider deadDigger saltMummy slayerNine brineWarden --n 24
node tools/tiers.js --enc rm_hill/<riot> --enc rm_dig/<kin graves> --enc rm_tomb/<nine>
node sim/crawl.js rm_hill rm_dig rm_tomb --n 30 --party 3 --metrics
node tools/pace.js rm_hill ; node tools/pace.js rm_dig ; node tools/pace.js rm_tomb
```
Target: party of 3 at L4 clears 1 with one rest; 2 at L6 with the dead and kin fighting each other; 3 at L8, not swept (the Nine return at dawn). Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps (overlay, 3 doors) - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-07)
| Area | Place | What |
|---|---|---|
| 1 | layout site `ritromgago` (bz_2_7/bz_2_6): bible grid at 1.5x, 60 × 28, salt crust, hill, jungle | Spear House (`@`, note) and offerings; Field of Spears (`stakes` props, solid, lanes kept); Keeper Luwofesho; north-road Guard (docile); barracks (Guard + Captain Thawazhome, docile, parley); Tlumbemuzhe streets (inn, relic stalls, Odo Farzil, Quiet House/Enyo); Mourners' camp (Yozha, Lumbe, hymn note); salt workers' camp (Tenga, Azhela); rakers (`raking_song_heard`); Rite pilgrims (docile); Mujugazi riders; brine pools (salt crabs); jungle-edge note; Drain mouth `ᚣ`; Old Workings head `ᚬ` and Sergeant Ngoro |
| 1d | `rm_drain` 30 × 14 | hacked niche (`rm_chips_source`), salt-mummy (asleep), crabs, wet-salt note; on to the dig's kin graves |
| 2 | `rm_dig` 80 × 29 (grid 2x) | Pillar Halls, west stair to `salt_long`; diggers on shift (docile, peace `rm_dig_flooded`); Brine Sump sluice (`rm_dig_flooded`); Counting House (Jabiku `jabiku_dig`, Patient brother, shift-board, writing-box: `jabiku_ledger`); the cut (shift; Ama, docile, parley; both peace `rm_ama_released`); Kin Graves (2 mummy rows asleep, grave goods); Nzhola's camp (`nzhola_found`, `nzhola_notes`, 1535 gold); Drain's end; carvings; Nine-Lock Door; stair down |
| 3 | `rm_tomb` 80 × 32 (grid 2x) | skeleton (ribs walkable props, spine and wings rubble), neck, open chest, tail; Wing Lake and Hoard Floor (`slayer_hoard` x2); 8 niches (one slayer each) and Old Fire's (two), docile, parley `old_fire`, peace `rm_nine_named`; Oath tablet (`rm_oath_read`); Dreaming Ledge (`rm_dream_seen`); 2 brine wardens |

Ways: Nine-Lock Door alts: lockstone (Odo, 300 gold after `rm_lockstone_known`) + `rm_order_known` (Azhela after `nzhola_found`, or reading `nzhola_notes`); `first_slain_name` (no setter); break it at party level 8 (sets `rm_dig_flooded`, `rm_nine_woken`). `salt_long` fall: force TN 13 or `salt_long_open` (Jabiku's `gallery` topic) (Ruling 1). Talk chain: Thawazhome `wage` -> Tenga `wage` (`rm_strike_won`) -> `mother` (`rm_ama_released`). Thawazhome `dig` needs the ledger (`rm_guard_told`). Old Fire `names` needs `rm_order_known`.

New: monsters `shrineGuard`, `mujugaziRider`, `saltCrab`, `deadDigger`, `saltMummy`, `slayerNine`, `brineWarden`, `ritePilgrim`; factions `salt_workers`, `slayers_nine`; goods `lockstone`, `jabiku_ledger`, `nzhola_notes`; tables `nzhola_camp`, `first_gold`, `jabiku_desk`, `slayer_hoard`; 13 NPCs. Riders under `cutthroats` (no Mujugazi faction). Mourners under `hegemony_temple`.

Departures: area 1 at 1.5x, not 84 × 60 (slot room); dig and tomb grids at 2x, not 70 × 60 / 60 × 84 (as the labyrinth). Site moved 1.1° south. Not built: Feast riot (calendar), the strike as an event, Guard storm, Nine at dawn (Ruling 4), Remnant, Dream stages, bones' fate (Ruling 7), Ngoro's bribe has no gate (the Old Workings are open), auction rivals.

## Rulings (the user, 2026-12-05: all defaults)
1. Who opens the salt-caves link? Recommend either end: Jabiku's diggers break it from the dig side (event at the Counting House), or the party digs it from the salt caves; both set `salt_long_open`.
2. **Ruled yes (the user, 2026-11-30).** `ritromgago_done` setter: dig resolved, Jabiku alive and stopped (roads 1, 4, and 2 if stopped). Recommend yes; roads 3, 5, 6 lose the recruit. Dialogue sets it; no code.
3. Tier II door, III dig behind a II stub (gap +2): no wall, a tell (shift-bell, bones on the path). Recommend accept.
4. Nine respawn each dawn while the bones lie there (bible). Recommend yes; off once `rm_bones_fate` is set.
5. Footprints (84 × 60, 70 × 60, 60 × 84) v the slot. Recommend the hill an overlay scaled to the slot; dig and tomb door maps at bible size.
6. Lockstone: auction and song in; stealing it a phase-5 stretch. Recommend that.
7. Bones' fate as dressing only (flag and revisit text). Recommend yes; real consequences wait for the main arc.
8. Bible dates conflict on the slaying; plans avoid dates. Recommend ask the bible owner (`ibrati_tomb.md` Ruling 6).
