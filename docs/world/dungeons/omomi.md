# Omomi, the drowned port
Status: ruled 2026-12-05 (defaults); built 2026-12-05 (branch `smaller-perils`). Was: draft (2026-11-30). Bible: `dungeons_road_wastes.md` "Smaller perils", "Omomi, the drowned port".

Tier I-II. Door: bz_5_1 [48,10] on the `omomi` road end from `oumorigo` (OVERWORLD §4, §7); layout stamp `omomi` at -108.75,-3.25 (`O` ruin with stair under it; walls, columns). Open land L2, area 1 L2 (gap 0); Iitanii d 1. 60 × 50 (bible). Half the port has slid into the sea.

## Areas
| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. The mole and the shore | I (L2) | 40 × 30 | `omo_mole` overlay on the stamp (harbour mole, smugglers' anchorage, wrecks) | new | Lamp-Men (wreckers, 6 in 2 groups), smugglers (Assay, Coilship agents), a beached ship | the false lights on a stormy night |
| 2. The drowned market | I-II (L3-4) | 36 × 28 | `omo_market` door map (the stair under the `O` ruin) | new | something large (alligator), drowned dead, a wreckers' stash | the large thing at the leftovers |

2 areas. Nothing exists but the stamp; all new.

## Entrances and links
| From | To | How |
|---|---|---|
| `oumorigo` road | 1 | road end at bz_5_1 [48,10] |
| 1 (ruin `O`) | 2 | stair down |
| 2 | 1 | the stair; a half-flooded sea-arch beyond, swim out to the anchorage (sneak exit) |

## Three settings
Standing: Free Lizards (pay to have Lamp-Men ended; `free_lizards` shared with Karvar plan Ruling 2), Lantern Order (hates their name; `lantern_order`), the smugglers (Assay, Coilship: no faction), Lamp-Men (`cutthroats`-like, none).

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | Lamp-Men in two groups on the mole's narrow footing: armor and shields beat knives and gaffs; a stormy night = false lights, a ship founders and wreckers go out: fight them on the shore, not the water | Calm nights: walk the strand; storm nights: the wreckers are busy with the ship | Smugglers (Assay/Coilship) pay for an unmolested anchorage: the party can sit on the mole as a toll-keeper. Free Lizards' bounty to end the Lamp-Men. Wreckers can be bought: leave the stash alone |
| 2 | The large thing (alligator; fight it dry, from the stair: armor and a long weapon; underwater it wins); drowned dead in the shallows | Stay on the columns and the dry arcade; the alligator hunts the waterline | The wreckers' leftovers: bring them to it, or lure it away; no talking with the thing (Ruling 2) |

Ways through: 1 fight / calm-night strand / toll deal. 2 fight dry / arcade / lure it with leftovers.

## Reused
Nothing built. `alligator` (tier 3, L2; may stand as the "something large", or a larger variant `omomiBeast` at tier 4), `zombie`, `bandit` template (wreckers), art `alligator`, `froglok-zombie`; `lantern_order` faction. Tileset: froglok ruin tileset (stand-in) + `w1/` sea and beach.

## Monsters and NPCs
| Who | Id | Sprite | Target M |
|---|---|---|---|
| Lamp-Man (wrecker) | `lampMan` (`bandit` base, faction `cutthroats`) | have `thief` tint | 0.6 |
| Lamp-Man chief | `lampChief` (`sellsword` base) | have `knight` kind | 1 |
| Smuggler agents | `smuggler` | have | 0.6 |
| The large thing | `omomiBeast` (`alligator` base, tier 4) | have `alligator` scale 1.4 | 2 |
| Drowned dead | `zombie` | have | 0.35 |

Sprite needs: 0 (wreck prop wanted, stand-in rubble).

## Art (never create_character)
Froglok ruin tiles half under water (stand-in `orc_mine` stone + water), `w1/` sea and beach. Props: wreck [rubble], false lantern pole [torch], stash chest [chest], broken columns [column]. No animation.

## Quests and flags
Proposed flags: `lampmen_ended`, `lampmen_paid_off`, `omomi_beast_dead`, `omomi_toll` (the party holds the mole). Quests, one line: "Put out the lamps" (Free Lizards, bounty); "The quiet anchorage" (smuggler contacts: reward and later contraband jobs). The Assay and Coilship contact feeds the larger smuggling thread; not planned here.

## Sims
```
node tools/tiers.js lampMan lampChief omomiBeast zombie --n 24
node tools/tiers.js --enc omo_mole/<wreckers> --enc omo_market/<beast>
node sim/crawl.js omo_mole omo_market --n 30 --party 3 --metrics
node tools/pace.js omo_mole ; node tools/pace.js omo_market
```
Target: L2 party clears the mole with a rest; the beast at L3-4 dry. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-05)
| Place | What |
|---|---|
| layout site `omomi` (bz_5_1), 10 × 6 | ruin stair `O` -> `omo_market`; the mole (plank) into the sea; two Lamp-Men groups; a smuggler |
| `omo_market` 30 × 13, new | the beast (`omomiBeast`, alligator art at 1.4; `omomi_beast_dead`), drowned dead, the wreckers' stash (`lampmen_stash_found`) |

New monsters `lampMan`, `omomiBeast`. Not built: stormy night, false lights, the sea-arch exit.

## Rulings (the user, 2026-12-05: all defaults)
1. Stormy night: a weather/time state for the false-lights event. Recommend a time-of-night flag set on rest or a timer, no weather system.
2. The large thing: plain alligator (tier 3), or a bigger `omomiBeast`? Recommend a bigger alligator variant (no new art; bible "Alligator").
3. Water: fighting in shallows or deep water gives the beast an edge. Recommend terrain `water` (deep) slows the party; no new mechanic.
4. Tier III in OVERWORLD table: planned I-II only. Recommend I-II; table row "I-III" is a stale cap.
5. Free Lizards faction: shared with Karvar Ruling 2. Recommend one `free_lizards`.
