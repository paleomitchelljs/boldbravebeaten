# Ibrati dragon-tomb
Status: ruled 2026-12-05 (defaults); built 2026-12-05 (branch `smaller-perils`). Was: draft (2026-11-30). Bible: `dungeons_road_wastes.md` "Smaller perils", "The Ibrati dragon-tomb"; `dungeons_dead.md` "Ritromgago" (the claw daggers; slaying-date mismatch, Ruling 6).

Tier II (I for the glass field). Door: trail to bz_4_4 [54,61] (OVERWORLD §7); layout stamp `ibrati` at -93.2,-2.2 (`B` tomb in fused glass, `⊙` glass ground). Open land L2, area 1 L2 (gap 0); Iitanii d 2. 60 × 50 (bible). The field is the glass terrain class (OVERWORLD §5, "glass | Ibrati tomb stamp only").

## Areas
| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. The glass field and warden-house | I-II (L2-3) | 60 × 50 | `ib_field` overlay on the `ibrati` stamp; warden-house is a walled cluster | stamp yes; overlay new | Lodge garrison (6-8), pilgrims swearing the Slayers' Oath, Ring of Scale scouts, wandering predators | the oath at the warden-house; crossing the glass |
| 2. The Rib Hall | II (L4) | 36 × 28 | `ib_ribs` door map (the barrow under `B`, roofed by the ribs; the slayers buried at its side) | new | Ring cell (3-4 diggers), a pair of nesting griffons in the pelvis arch | catching the cell, or helping it carry a rib; the griffons |

2 areas. Nothing built except the stamp (`data/outdoors.yaml` already carries `B`).

## Entrances and links
| From | To | How |
|---|---|---|
| trail | 1 | bz_4_4 [54,61]; the glass begins at the field edge |
| 1 warden-house | 2 | stair at the barrow mouth; the Lodge controls it by day |
| 2 | 1 | stair; a rib-gap at the back (the Ring's own way out) |

## Three settings
Standing: Ibrati Lodge (new faction `ibrati_lodge`), Ring of Scale (cell; hidden), pilgrims.

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | Garrison in the glass: glass cuts boots to ribbons (hazard); armored feet and slow walking only; fight at the house, not on the field | Cross by night on the old pilgrim path (a marked line of un-glassed stones); the Ring's runners use it | Swear the Slayers' Oath at the warden-house (a deed: sets standing), pilgrims gossip, the warden listens to the cell's tip |
| 2 | Cell diggers in the barrow's cramped bays: armor and shields; the griffons hit hard from the arch (do not wake them); a killed griffon pair costs the Lodge's omen | Quiet in the barrow: the griffons nest above and wake at noise; the rib-gap at the back is unwatched | Catch the cell: the Lodge rewards. Help the cell: the Ring rewards (gold, a claw dagger). Or let the griffons stand: both sides read it as theirs |

Ways through: 1 fight / night path / oath. 2 fight the cell / quiet / pick a side.

## `ibrati_lodge_standing` (the Crusader's join flag; OVERWORLD §8)
`start.yaml` `crusader` `join: {flag: ibrati_lodge_standing}`; nothing sets it. Plan: the flag is set when the party (a) swears the Slayers' Oath at the warden-house **and** (b) does one Lodge deed: catch the Ring cell, or return a tooth-blade / claw dagger bought on the Ritromgago link (`salt_caves.md`, `ritromgago`), or finish "The Warden's errand". Set by quest `lodge_oath` completion. Alternative: faction standing threshold on `ibrati_lodge`; `join` currently takes a flag only (check `src/game` before building; Ruling 1).

## Reused
`data/outdoors.yaml` `ibrati` stamp. Art `griffon` (data/art.yaml; no monster yet), `knight`, `lizardfolk-warrior`. Templates `militia` (Lodge garrison), `sellsword`/`bandit` (Ring diggers). Tileset: green glass class (A/B/C terrain, tilesets.yaml); rib-vaulted barrow new (stand-in `orc_mine` + rubble ribs).

## Monsters and NPCs
| Who | Id | Sprite | Target M |
|---|---|---|---|
| Lodge garrison | `lodgeGuard` (`militia`, faction `ibrati_lodge`) | have `knight` | 0.6 |
| Lodge warden | NPC | have `hooded-knight` | n/a |
| Ring digger | `ringDigger` (`bandit` base) | have `thief` | 0.6 |
| Ring cell leader | NPC / mini-boss | have `shadow-knight` | 1 |
| Griffon (pair) | `griffon` (data, new; tier 4) | have `Griffon` art (no monster) | 2 each |

Sprite needs: 0 (rib props wanted).

## Art (never create_character)
Tileset: green glass ground exists; rib-vaulted barrow (new; stand-in), Slayers' graves. Props: rib [column], pelvis arch [arch], bone heap [rubble], oath stone [altar]. No animation.

## Quests and flags
Proposed flags: `slayers_oath` (sworn), `ibrati_lodge_standing` (the join flag), `ring_cell_caught`, `ring_cell_helped`, `griffons_spared`. Quest, one line: "The Warden's errand" (catch or help the cell; Lodge or Ring). A claw-dagger item `dragon_claw_dagger` sold to the Lodge (Ritromgago link).

## Sims
```
node tools/tiers.js lodgeGuard ringDigger griffon --n 24
node tools/tiers.js --enc ib_field/<garrison> --enc ib_ribs/<cell> --enc ib_ribs/<griffons>
node sim/crawl.js ib_field ib_ribs --n 30 --party 3 --metrics
node tools/pace.js ib_field ; node tools/pace.js ib_ribs
```
Target: L2-3 party handles field and cell; griffons at L4. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-05)
| Place | What |
|---|---|
| layout site `ibrati` (bz_4_4), 10 × 6 glass | Rib Hall `B` -> `ibrati_ribhall`; griffons (docile, spared by default); Ring diggers (help: `ring_cell_helped`); Lodge warden (`lodge_told_ribs`); garrison (docile); glass note |
| `ibrati_ribhall` 26 × 11, new | slayers' tombs, oath-stone (`slayers_oath_read`), Ring cell (docile, peace `ring_cell_helped`) |

New monster `griffon` (art exists). Not built: glass hazard (Ruling 2). 2026-12-12: no quest; `lodge_warden` `swear` (`slayers_oath`) + `deed` (`ring_cell_caught`: ringcell beaten) sets `ibrati_lodge_standing`. Other deeds (blade return, errand) later.

## Rulings (the user, 2026-12-05: all defaults)
1. Standing flag: quest-completion flag or faction threshold on `join`? Recommend the flag via quest `lodge_oath`; no engine change.
2. Glass hazard: foot damage each step without boots or on a run; safe on the marked path. Recommend a terrain hazard (small bleed, `glass` class), disabled with armored feet.
3. Griffons: new `griffon` monster (art exists), tier 4, avoidable; killed or spared. Recommend avoidable, spared by default.
4. Lodge or Ring: the party may pick either, not both. Recommend both reachable once, flags decide.
5. Footprint 60 × 50: the glass field is a 60 × 50 overlay. Recommend scale to the slot.
6. Bible dates conflict: Smaller perils gives the dragon's death in 1660, Ritromgago gives 1535. Recommend ask the bible owner; plans avoid dates.
