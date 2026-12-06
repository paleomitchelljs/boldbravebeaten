# Salted fields (Uktiw and Mii'isib)
Status: ruled 2026-12-05 (defaults); built 2026-12-05 (branch `smaller-perils`). Was: draft (2026-11-30). Bible: `dungeons_road_wastes.md` "Smaller perils", "The salted fields of Uktiw and Mii'isib".

Tier I-II. Open ground, no door to the plain: salt stamp at -97.0,-1.25 (layout `salted_fields`, `F` fields) and the band `salted_fields` (box -98.5..-95.5, -2.2..-0.3; salt share 0.75; wander: skeletons, zombies, raptors, bandits). Open land L2, area levels 2 (gap 0). Trail from `biyiniy` (OVERWORLD §7, bz_4_4 [6,48]). Per CLAUDE.md the ruins are walked on the overworld; only the flooded granary is below ground behind a surface mouth. 80 × 60 (bible).

## Areas
| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. The salt plain | I-II (L2-3) | 80 × 60 | `sf_plain` overlay on the stamp (white crust over grey mud; salt-glazed houses; dead orchards) | stamp yes; overlay new | press-gangs, deserters, cotton-thieves (bandits); the restless dead (wander); brine sinks | a laden mule goes through the crust |
| 1a. Mii'isib council house | I | one building, ~12 × 10 | `miisib_council` (walked cluster building; records room) | new | scavengers; a Iitanii clerk | the council's last records: the councillors knew |
| 2. The granary | II (L4) | 24 × 20 | `miisib_granary` door map, flooded cellar under the grain hall | new | salt-preserved dead (props), drowned dead (zombies) | the sluice-plans in a sealed chest |

2 areas plus one building. Nothing exists but the stamp and band.

## Entrances and links
| From | To | How |
|---|---|---|
| `biyiniy` trail | 1 | the plain's edge; the salt band begins |
| 1 | 1a | walk in |
| 1 | 2 | stair mouth in the grain hall, found by the cellar's smell; or an orchard sinkhole (fall, damage) |
| 2 | 1 | stair back; no link elsewhere |

## Three settings
Standing: Iitanii (reclamation scheme; faction to add or `burbuma_*` check), bandits (`cutthroats`), none else.

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | Press-gangs (4-6, armor and shields), deserters (2-3), skeletons from the crust: armor beats everything; a sink swallows a laden mule: do not fight on crust, fight on the glazed houses' floors | Walk the glazed ground (not the white crust, it breaks): a mapped path; night camps | Press-gang captain sells passage; deserters sell the sink map; Iitanii officer pays for the plans |
| 1a | records room guarded by 2 scavengers | the clerk's copy | the clerk reads the councillors' record aloud for a witness |
| 2 | Drowned dead in water chest-deep: slow, armor works; salt-dead are inert | Plank walks; crawlers hunt vibration; the chest sits above the tide line | Iitanii's scheme: the plans go to the Iitanii officer (reclamation, with the Naalda's flood) or to a rival (see Ruling 3) |

Ways through: 1 fight (glazed ground) / mapped path / buy the sink map. 2 fight / planks / buy the key from the officer.

## Reused
Layout stamp `salted_fields` and band (rules: set salt 0.75). Monsters `skeletonSquad`, `zombieHorde`, `raptorPack`, template `bandit`, art `froglok-zombie`/`skeleton`. Tileset: `desert/` recoloured white (bible; 3.x salt terrain class exists, "white crust ground, no scatter"); stand-in the salt class tiles.

## Monsters and NPCs
| Who | Id | Sprite | Target M |
|---|---|---|---|
| Press-gang | `bandit` x4-6 (faction `cutthroats`) | have `thief` | 0.6 |
| Deserter | `sellsword` template | have `knight` kind | 0.6 |
| Salt-crusted dead | `zombie`, `skeleton` | have | 0.35-0.6 |
| Iitanii officer, clerk | NPCs | have `knight`, `rogue` | n/a |
| Salt-preserved dead in granary | props | stand-in `froglok-zombie` tint | n/a |

Sprite needs: 0.

## Art (never create_character)
Salt crust stamp exists; salt-glazed human houses (new tiles; stand-in `ruinwall`), brine sink (hazard tile, stand-in water), dead orchard trees, a flooded cellar. No animation.

## Quests and flags
Proposed flags: `miisib_records_read`, `sluice_plans_taken`, `burbuma_scheme` (given to the officer or kept), `brine_map_bought`. Quest, one line: "Flush the salt" (Iitanii officer wants the sluice-plans). Seed for the Iitanii/Iitanii arc: the plans reveal which council knew; nothing mechanical.

## Sims
```
node tools/tiers.js bandit sellsword skeleton zombie --n 24
node tools/tiers.js --enc sf_plain/<press-gang> --enc miisib_granary/<drowned>
node sim/crawl.js sf_plain miisib_granary --n 30 --party 3 --metrics
node tools/pace.js sf_plain ; node tools/pace.js miisib_granary
```
Target: L2 party survives the plain via the glazed path; granary at L3-4. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-05)
| Place | What |
|---|---|
| layout stamp `salted_fields` (bz_4_4), 11 × 6 | council house records (`miisib_records_read`), grain-hall stair `q` -> granary, press-gang, Burbuma's foreman (`sluice_plans_asked`), deserters |
| `miisib_granary` 24 × 12, new | salt-preserved dead (props), drowned dead, the sluice-plans chest (`sluice_plans_found`) |

New faction `burbuma`. Not built: brine sinks (Ruling 1), buyers for the plans (Ruling 3), the plain at 80 × 60.

## Rulings (the user, 2026-12-05: all defaults)
1. Brine sinks: a terrain hazard (a walked square drops a laden character / mule; unlaid ground safe). Recommend a hidden hazard tile, revealed by the sink map or Perception.
2. The granary as a single door map versus a stair in the grain hall. Recommend door map behind the hall.
3. Who gets the sluice-plans: Iitanii only, or a rival too? Recommend Iitanii and the Free Cities' rival as two buyers (no faction code; flags).
4. Faction for Iitanii: there is `barjiy_*`/`iitanii_*` but no Iitanii; add one `burbuma` or reuse `iitanii_traders`? Recommend new `burbuma`, standing only.
5. Footprint 80 × 60 on a 64 slot. Recommend the plain drawn to the band (≈64 wide).
