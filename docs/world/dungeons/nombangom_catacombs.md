# Nombangom catacombs
Status: ruled 2026-12-05 (defaults); built 2026-12-05 (branch `smaller-perils`). Was: draft (2026-11-30). Bible: `dungeons_road_wastes.md` "Smaller perils", "The bull-cult catacombs of Nombangom"; `cities_southeast.md` (Exits note: Tier II; Nombangom has no own section there).

Tier I-III (bible: II-III). Door: a door in Nombangom, bz_7_5 [54,35] (OVERWORLD §7); settlement `nombangom` (kit `human`, side 10, record `nombangom`, `K` mark at [3,3] "The catacombs' stair, barred (phase 5)"). Open land L3, area 1 L2 (gap -1): easiest start of the three Isdi-ring Tier I-II doors. 60 × 60 (bible). Ruled by Shimbangolo (the bible's city; the town text is in `cities_*`, check before data).

## Areas
Levels: §6 (I 1-3, II 4-5, III 6-7).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. The niche galleries | I-II (L2-3) | 34 × 26 | `nb_niches` door map (stair under the temple, `K`) | new | bull-masked dead in niches (skeletons that wake when disturbed), temple acolytes, a prison-keeper and one guard | the condemned led in; the bull masks on the wall |
| 2. The maze | II (L4) | 40 × 30 | `nb_maze` | new | bull-masked skeleton packs, wandering condemned (NPC prisoners), a trapped gallery | the bell: priests ring it when the minotaur is fed |
| 3. The dawn door and the bull's den | II-III (L5-6) | 30 × 24 | `nb_den` | new | the minotaur, the calf-keeper priest | the far door at dawn; the bull |

3 areas; sum fits 60 × 60 as joined maps. Nothing exists but the `K` mark and the town record.

## Entrances and links
| From | To | How |
|---|---|---|
| Nombangom temple (stair `K`, door in the cluster) | 1 | barred by day; opens by (a) condemned: led in under guard, no choice; (b) a priest's leave; (c) forced (`forceTn`, loud) |
| 1 | 2 | a gallery gate; the condemned are driven through |
| 2 | 3 | a long gallery to the den |
| 3 | far door (dawn) | `bz_7_5` outside: a door at the foot of the Southern Range, open at dawn only; the pardon |
| 1 | prison cells | the jail-break route (bible: "jail-break by other means"): a back cell door |

## Three settings
Standing: the bull-cult priests (new faction `bull_cult`), the city justice (Shimbangolo; `town_watch`-like), the Assay (buys the blood through its house).

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | Masked dead wake in niche rows: fight in the aisle, armor and maces; each niche opened wakes one | Walk quietly between the niches; the dead sleep until disturbed (a bell or a touch) | Acolytes sell a priest's leave; the keeper takes a bribe; a condemned fellow knows the maze |
| 2 | Skeleton packs in side galleries; trapped bays: armor and shields; the minotaur's bell calls it to feed | Stay clear of the bell-line; the dead hunt noise; the condemned's route is marked by scratches | The condemned guide you for freedom; a calf-keeper priest gives the route for a service |
| 3 | The minotaur (tier 4, L4 data; here L5-6 flavour): armor and a pole weapon; the dawn clock forces the fight | Pass the den while it sleeps, door at dawn; drag lure meat | Priests bargain: their bell silences it; sell its blood through the Assay: buy the lure from the keeper |

Ways through: 1 fight / quiet / leave or bribe. 2 fight / quiet / guide. 3 fight / sleeping / the bell and the keeper.

## Entering
Three ways in matter: (a) condemned: the party is sentenced after a Nombangom crime (a script: caught, no choice; or a rescue: save a named condemned); (b) enter to save someone (the jail-break); (c) the priests' leave. Exits: the far door at dawn is the pardon: a flag `nb_pardoned` clears the sentence. Never come out: you are not pardoned; the town hunts you.

## Reused
Nothing built. `skeleton`, `skeletonSquad`, `minotaur` (tier 4, L4; art `minotaur`, `minotaur-large`, `minotaur-axe`), `bandit` template, `militia`. Tileset: Pixel Crawler catacomb tiles (bible; stand-in `orc_mine`).

## Monsters and NPCs
| Who | Id | Sprite | Target M |
|---|---|---|---|
| Bull-masked dead | `bullDead` (`skeleton` base; mask) | have `skeleton` | 0.6 |
| Acolyte, calf-keeper | NPC / `militia` base | have `knight`, `hooded-knight` | 0.6 / 1 |
| Prison-keeper, guard | `militia` | have | 0.6 |
| The minotaur | `minotaur` (existing, tier 4; raise to L5 in the den) | have `minotaur-large` | 2 |
| Condemned | NPCs | have `froglok`, `lizardfolk` | n/a |

Sprite needs: 0 (bull masks wanted as a prop, stand-in `skull`).

## Art (never create_character)
Tileset: Pixel Crawler catacomb tiles (stand-in `orc_mine`). Props wanted, stand-ins in brackets: niches with bull masks [chest], the bell [brazier], the far door [door_south], dawn light [torch]. No animation.

## Quests and flags
Proposed flags: `nb_condemned` (entered under sentence), `nb_pardoned`, `nb_priest_leave`, `bull_blood_sold`, `minotaur_dead`. Quests, one line: "Save the condemned" (jail-break or rescue); "The Bull's blood" (the Assay contract; moral). A kill of the minotaur: the city hunts you or praises you (Ruling 4).

## Sims
```
node tools/tiers.js bullDead minotaur --n 24
node tools/tiers.js --enc nb_niches/<dead> --enc nb_maze/<packs> --enc nb_den/<minotaur>
node sim/crawl.js nb_niches nb_maze nb_den --n 30 --party 3 --metrics
node tools/pace.js nb_niches ; node tools/pace.js nb_maze ; node tools/pace.js nb_den
```
Target: party of 3 at L2 clears area 1 with one rest; minotaur at L4-5 (M 2: a hard counter, fine). Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-05)
| Place | What |
|---|---|
| town `nombangom` mark `K` (bz_7_5) | stair -> `nb_catacombs` |
| `nb_catacombs` 32 × 16, new (grid at 2x) | bull-masked dead (props), the Bull (`minotaur`, `nb_bull_dead`), far door (`nb_far_door`) |

New faction `bull_cult`; NPC `nb_priest` (leave 20 gold, `nb_leave`) not yet placed (the town has no temple mark).
Minotaur unchanged: 94% / 100% at L5 (Ruling 3 raises its level; not done). Not built: dawn clock, condemned entry.

## Rulings (the user, 2026-12-05: all defaults)
1. Condemned entry: a scripted sentence after a Nombangom crime, or only a rescue. Recommend rescue and priests' leave only; condemned as an optional route.
2. The dawn clock: the far door opens only at dawn (time of day). Recommend a rest-timer (a minimum-night count), not a real clock.
3. Minotaur: existing `minotaur` tier 4 (L4) at an L5-6 den. Recommend keep tier 4, raise level to 5; no new monster.
4. Killing the Bull: city outcome (hunted vs praised). Recommend a single flag, both reactions tied to standing with `bull_cult` and Shimbangolo.
5. Faction `bull_cult`: new, standing only. Recommend yes.
6. Bible has no town section for Nombangom here; the city's record is in the town data (`nombangom`). Recommend check it before the data step.
