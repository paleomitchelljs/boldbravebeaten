# Muzhunmunyo salt caves
Status: ruled 2026-12-05 (defaults); built 2026-12-05 (branch `smaller-perils`). Was: draft (2026-11-30). Bible: `dungeons_road_wastes.md` "Smaller perils", "The Muzhunmunyo salt caves"; `dungeons_dead.md` "Ritromgago" (area 2 "The Salt Caves and the Dig", the lock, Nzhola's tunnels).

Tier I-II (stub III at the link). Door: bz_2_7 [2,30], trail from `shezheua` (OVERWORLD §7); layout stamp `salt_caves` at -82.4,10.1 (`T` cave mouth crusted white). Open land L2, area 1 L2 (gap 0): Zhomelonga's only Tier I. 60 × 40 (bible). Second way in: the oldest gallery -> Ritromgago's Old Workings (OVERWORLD §7: "salt caves -> Ritromgago").

## Areas
Levels: §6 (I 1-3, II 4-5).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. The working face | I (L2) | 36 × 28 | `salt_works` door map | new | convict gangs (about 12, unarmed workers), 4 guards, the salt-warden | the warden's ledger and the open hand: both sides pay him |
| 2. The old galleries | I-II (L3) | 40 × 26 | `salt_old` | new | salt-dead (corpses, props, not monsters), brine crawlers, Jabiku's buyers (2-3 with a cart) | the salt-dead in their rows; a collapse; the brine sump |
| 3. The long gallery | II (L4) | 24 × 10 (stub) | `salt_long` | new | none placed; a fall that has been dug half open | the way north-east, "no one has proved it connects" |

3 areas (3 a link stub). Nothing built in the repo; all new. Footprints sum inside 60 × 40 as joined maps.

## Entrances and links
| From | To | How |
|---|---|---|
| `shezheua` trail | 1 | bz_2_7 [2,30]; the cave mouth `T` |
| 1 | 2 | the old gallery mouth behind the workings; or a convict's route round the guards |
| 2 | 3 | a gallery bricked or fallen; dig by pick (forced, loud) or a convict's chart |
| 3 | Ritromgago "Old Workings" (area 2, `ritromgago` plan) | one-way until the far side is dug; the same galleries the dig uses. Tier III: do not open before the Ritromgago plan (Ruling 1) |
| 2 sump | 1 | brine channel: swim or crawl, a sneak shortcut |

## Three settings
Standing: Hegemony (`hegemony_court`, `hegemony_traders` exist), the convicts (new group, standing only), Jabiku's buyers (grave-cult adjacent; not Venril's court). The salt-warden is a broker, not a faction.

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | 4 guards in aisles of rakes and carts: armor beats clubs; 12 convicts join the party's side if freed | Night shift change; carts hide; the warden's keys on a nail | Warden takes bribes from both sides: pay him to look away, or pay the convicts' chain-boss for an escape (convicts want out). Hegemony trader tip-offs |
| 2 | Brine crawlers (armor and mace), collapse risk when blades ring on pillars (noise) | Crawlers hunt vibration: step light on salt; the sump skips the room | Buyers deal: salt-dead for gold (the party selling corpses is legal to the Hegemony, odious to temples; Ruling 4). Or refuse: the buyers watch for the Shrine Guard |
| 3 | stub | a half-dug fall | Nzhola's notes (found here only on revisit) |

Ways through: 1 fight / key theft / bribe. 2 fight / sump / buyers. 3 dig / chart / stop.

## Reused
Nothing built. Reusable: `mummy` (as the salt-dead if ever animated; here props), `rustBeetle` (stand-in brine crawler), art `lizardfolk-alt` (convicts), `froglok-zombie` tint; template `militia` as guards (faction `hegemony_court`). Tileset: `cinder/` mine walls recoloured white (bible) -> stand-in `orc_mine`.

## Monsters and NPCs
| Who | Id | Sprite (have / need) | Target M |
|---|---|---|---|
| Mine guard | `saltGuard` (`militia` base, faction `hegemony_court`) | have `lizardfolk-warrior` | 0.6 |
| Salt-warden | NPC / mini-boss | have `lizardfolk-knight` | 1 |
| Convict | NPC | have `lizardfolk-alt` | n/a |
| Brine crawler | `brineCrawler` (data, Ritromgago shares it) | stand-in `rustBeetle` art | 0.6 |
| Buyer, driver | `bandit` template reskin | have `thief` | 0.6 |
| Salt-dead | prop (corpse) | need: salt-mummy prop. Stand-in `froglok-zombie` tint, non-hostile | n/a |

Sprite needs: 1 prop (salt-mummy), stand-in above.

## Art (never create_character)
Tileset: `orc_mine` stand-in; wanted: `cinder/` white-recoloured mine walls. Props: salt pillars [column], brine pools [water], rakes [rubble], salt-dead rows [bones], convict carts [barrel], bricked arch [locked door]. No animation.

## Quests and flags
Proposed flags: `salt_warden_bribed`, `convicts_freed`, `salt_dead_sold` (repercussions), `salt_long_open` (3 dug, links Ritromgago). Quests, one line: "Chain gang" (convict boss, free the gang); "Buyers from the hill" (sell or stop the salt-dead trade; feeds Jabiku's lead). Claw daggers from Ritromgago's kin graves are also sold to the Ibrati Lodge (see `ibrati_tomb.md`); not here.

## Sims: tiers.js --enc, crawl.js, pace.js
```
node tools/tiers.js saltGuard brineCrawler bandit --n 24
node tools/tiers.js --enc salt_works/<guards> --enc salt_old/<crawlers>
node sim/crawl.js salt_works salt_old --n 30 --party 3 --metrics
node tools/pace.js salt_works ; node tools/pace.js salt_old
```
Target: party of 3 at L2 clears 1 with one rest, 2 at L3; 3 is not swept. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-05)
| Place | What |
|---|---|
| layout site `salt_caves` (bz_2_7) | cave mouth `T` -> `salt_works`; guards (docile); salt-ruined fields note |
| `salt_works` 30 × 17, new (areas 1 and 2 joined) | salt-warden (bribe 10 gold, `salt_warden_paid`), convicts (`convict_chart`), guards (docile), the warden's other ledger (`salt_ledger_read`), salt-dead props, brine crawlers, Jabiku's buyers |
| `salt_long` 22 × 6, new (area 3 stub) | the fall (force TN 13, or `salt_long_open` from Jabiku), then on to `rm_dig` (2026-12-07) |

Departures: areas 1 and 2 one map (Ruling 3 asked three). Not built: selling the salt-dead (Ruling 4), the link.

## Rulings (the user, 2026-12-05: all defaults)
1. The link to Ritromgago: build the stub area 3 now and the link at the Ritromgago plan? Recommend yes; one-way blocked, the other side opens from the dig (flag `salt_long_open`).
2. Salt-dead as props (bible: "not undead"), not monsters. Recommend yes; hostile ones live in Ritromgago's kin graves.
3. Footprint 60 × 40: accept three joined maps (36×28, 40×26, 24×10). Recommend yes.
4. Selling the salt-dead: a moral choice with a standing cost (Patient or temples). Recommend sale allowed, a standing hit with one faction (`hegemony_temple`), no code beyond a flag.
5. Warden: both-sides bribe. Recommend scripted dialogue, no AI.
