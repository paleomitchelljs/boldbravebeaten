# Inggomi
Status: ruled 2026-12-05 (defaults); built 2026-12-05 (branch `inggomi`). Was: draft (2026-11-30). Bible: `dungeons_road_wastes.md` "Inggomi" (what happened, Mother Ibexu's city, areas I1-I3, cast, Allies, The map, The return, Three ways through, Ties, Revisits, Art). Plot stays in the bible; this file plans mechanics.

Tier II (I3 II-III). Door: trail from `insoma` to bz_5_2 [10,29] (OVERWORLD §7); layout stamp `inggomi` at -106.75,-4.75 (`Q` burned street roped off with lanterns). Open land L1 (Iitanii d 0), area 1 L4: gap **+3** (§6), ruled: stays in Iitanii's slot with a Lantern Order quarantine line as the tell. The line is the dungeon's first area, not a wall: three ways past it (below).

## Areas
Levels: §6 (II 4-5, III 6-7). Footprints in squares as written in the bible.

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| Q. The quarantine line | tell | ~14 × 8 on the road | `ig_line` overlay (lantern ropes, stockade, camp) | new | Warden Sirrip and 12 wardens; Umeja's refugee camp | the warden's challenge at the rope: "Papers, or the fire" |
| I1. The Ash Gate and the Burn | II (L4) | 70 × 50 | `ig_burn` overlay on the slot (walked: ash quarter, dead market, cistern-house, cellar) | new | wardens, ash-ghosts, stray dead, 3 scavengers | the dusk walk of the ash-ghosts; the dead market |
| I2. The Quiet House | II (L4-5) | 60 × 50 | `ig_quiet` door map (hospice, choir hall, Stone Wall, landing, sea-gate, harbour edge) | new | the dead, Choir-Master Oumbe and 40 singers, Ibexu, Zhaze | the dusk song; the audience with Ibexu |
| I3. The Cistern | II-III (L5-6) | 50 × 40 | `ig_cistern` door map (shaft from I1 4) | new | drowned dead, ghouls, Ime | Ime's chain; the sealed barge landing |

4 areas (one tell). Nothing exists in the repo; all new. I3 landing (I3 8) is sealed at Tier II, opens on revisit (stub only).

## Entrances and links
| From | To | How |
|---|---|---|
| `insoma` trail | Q | bz_5_2 [10,29]; the line stands on the road 12 squares short of the Ash Gate |
| Q | I1 | past the rope: leave from Sirrip, the refugees' moonless-night route, or by force |
| I1 3 | I2 | streets where the dead keep their hours; door at the hospice |
| I1 4 | I3 1 | shaft down from the cistern-house; I3 back up |
| I2 7 (sea-gate) <-> I3 7 | passage under the Quiet House |
| I2 8 harbour | sea (reed-boat from Insoma) | second way in: the harbour, bypassing the line; moonless nights a ship without lights calls (sealed content at Tier II) |
| I2 5 Stone Wall | Ihizingo C2 | carried item: the ninth-sack stone (flag `ninth_stone_taken`; `ihizingo.md`) |

## The tell (gap +3)
At the end of the Insoma trail: lanterns on stakes, a pyre-ground of fresh ash, a stockade, a camp of froglok refugees. Wardens burn what comes out and turn back looters. A party under L4 is warned in plain text by Sirrip ("Nothing past the rope walks as a man does"); a quiet visual cue (dead in the street at dusk) is the second tell. The dungeon is not blocked: it is a hard counter that announces itself.

## Three settings
Standing: Lantern Order (`lantern_order` exists), the Patient (new), the refugees (new), Ibexu (a private standing flag). Per the bible: fire outside the gate is what earns Ibexu's ear; carrying flame makes ash-ghosts rise and Ibexu send everything.

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| Q | 12 wardens with torch-spears: armor and shields; killing wardens makes the Order hostile Siege Belt wide | The refugees' moonless-night route (Umeja leads, ropes along the burned wall); the harbour way from Insoma | Sirrip: errand to "burn the city clean" (leave to pass, lends wardens); a long night of talk draws out his doubt. Umeja: stones for entry |
| I1 | The dead are many and slow while the choir sings; any fight within earshot stops the song and wakes the city. Ash-ghosts shrug steel; rise only against flame carriers. Fire burns the dead well and is exactly what makes Ibexu send all | The dead keep hours: walk at their pace, carry a bucket on the water-line, they ignore you; scavengers' cellar gives patrol timing | Scavengers sell the dead patrol's timing; refugees talk; the dead ignore standing Patient |
| I2 | Choir hall: silence Oumbe and the city wakes (hard fight, 40 singers: do not); washing rooms and wards are quiet | The choir covers noise at dusk; the Stone Wall is a classic burglary (take your stone, or the ninth-sack stone); the landing (Zhaze) | Ibexu talks to anyone who left fire outside: map for Sirrip's confession; stones to an unarmed family; Zhaze turned with the ossuary ledger |
| I3 | Ghouls are fast, claws numb: close ranks, trust armor; drowned dead stand to the chin in the cistern | Walk the water-line; stay off the warren side; the cracked sewer is readable unseen | Ime: frees only if someone ends her hunger without fire (Tier III ask: a feeding by an offered corpse, or a mercy); Ibexu present only by speech |

Ways through: Q leave / moonless route / fight wardens. I1 fight (do not) / hours and the bucket / scavenger timing. I2 audience / Stone Wall burglary / silence the choir (suicidal). I3 close ranks / water-line / Ime's mercy.

## The map (flag decides the Plague arc)
One item: `ibexu_map`, a reed tube. Holder decides by deed; only flags are planned now:
| Outcome | Flag | Effect |
|---|---|---|
| Sirrip burns it | `map_burned` | Order keeps standing; grievance stays |
| Carried to Sister Ishat | `map_to_ishat` | Order confesses, rule changes (water first) |
| To King Oumooumo (Insoma) | `map_to_insoma` | Order barred from the Siege Belt |
| To the Patient | `map_to_patient` | recruitment rises in every city |
The return (fire, exodus, Quiet Return) is the arc's end, not planned here: flags `inggomi_return_fire / _exodus / _quiet` reserved.

## Reused
Nothing built. Reusable: `zombie`, `zombieHorde`, `ghost`, `skeleton`, `mummy`; art `froglok`, `froglok-plain`, `froglok-zombie`, `bone-wraith`, `spectre`, `lizardfolk-alt`; template `militia` (wardens: reskin with faction `lantern_order`, `kind: knight`). Factions: `lantern_order` exists; `patrol` none (Ruling 4).

## Monsters and NPCs
M as in `karvar_cellars.md`. Targets, not measured.

| Who | Id | Sprite (have / need) | Target M |
|---|---|---|---|
| Lantern warden | `lanternWarden` (data; `militia` base) | need: scorched long coat, hooded lantern, torch-spear. Stand-in `knight` kind tinted | 0.6 |
| Plague dead | `zombie`, `zombieHorde` | have `froglok-zombie` | 0.35 / 1 horde |
| Ash-ghost | `ashGhost` (data, `ghost` base: steel-resistant, rises vs flame) | have `bone-wraith` tint | avoidable |
| Choir singer | `choirDead` (data, `zombie` base) | have `froglok-zombie` | 0.35 |
| Choir-Master Oumbe | NPC / mini-boss | need: dead froglok chorister, scroll. Stand-in `froglok-zombie` | 1 |
| Ghoul | `froglokGhoul` (data, fast, numbing claws) | have `froglok-zombie` tint (known gap) | 1 |
| Ime | `ime` (data, chained ghoul) | need: thin burned froglok ghoul in chain. Stand-in `froglok-zombie` | 1 |
| Mother Ibexu | NPC (non-combat) | need: old vast grey-green froglok priestess, apron, black-glass lantern. Stand-in `froglok-plain` tint | n/a |
| Zhaze, Sirrip, Umeja | NPCs | have `lizardfolk-alt`, `knight`, `froglok` | n/a |

Sprite needs: 4 (warden, Ibexu, Ime, Oumbe); stand-ins above; none created now.

## Art (never create_character)
Tileset: new froglok tileset (domes on stilts, canals, tide-gates; shared with Ihizingo and the Crown, stand-in `orc_mine` and `w1` marsh and reeds), `cinder/` ash for the Burn, Pixel Crawler tiles for cistern and ossuary. Props wanted, stand-ins in brackets: reed beds [chest rows], ancestor-stone wall [rubble], black-glassed lantern [brazier], pyre [brazier], tide-gate wheel [lever], reed-boat [wreck], stacked bones [rubble], lantern-and-rope line [stake]. No animation.

## Quests and flags
Proposed flags: `inggomi_leave` (Sirrip passes you), `sirrip_confessed`, `ibexu_map` (item held), `stones_returned`, `ninth_stone_taken`, `choir_silenced`, `ime_freed`, `ledger_read` (ossuary ledger: Zhaze turns), plus the map flags above. Quests, one line: "Burn it clean" (Sirrip, lantern_order); "Grandmother's stone" (Umeja, refugees); "What the ledger says" (ossuary ledger north: leads toward Shegambea; not planned here); "Ime's hunger" (Ibexu). Prerequisite for Tier III revisit: the Barge landing opens (stub the sealed door).

## Sims: tiers.js --enc, crawl.js, pace.js (about a day an area)
```
node tools/tiers.js lanternWarden zombie froglokGhoul ime choirDead --n 24
node tools/tiers.js --enc ig_line/<wardens> --enc ig_burn/<dead patrol> --enc ig_cistern/<ghouls> --enc ig_cistern/<ime>
node sim/crawl.js ig_burn ig_quiet ig_cistern --n 30 --party 3 --metrics
node tools/pace.js ig_burn ; node tools/pace.js ig_quiet ; node tools/pace.js ig_cistern
```
Targets: a party of 3 at L1 loses to a fight anywhere inside (the +3 gap: hard counter); at L4 the Burn is a sneak or talk area; ghouls at L5-6. Crawl excludes the choir and ash-ghosts. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps (overlay, I2, I3) - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-05)
| Area | Place | What |
|---|---|---|
| Q, I1 | layout site `inggomi` (bz_5_2), one 40 × 11 stamp (bible I1 grid) | Lantern post (Sirrip: pass `sirrip_pass`; the fire topic needs `ibexu_map_seen`), Ash Gate wardens (docile, peace `sirrip_pass`), pyre-ground, refugee camp (Umeja, `umeja_met`), cistern-house shaft, ash-ghost ring (docile), dead market (docile), looters' cellar (`dead_patrol_known`), way on to I2 |
| I2 | `ig_quiet` 84 × 28, new (bible grid at 2x) | wards, washers, sea-gate keepers (all docile: the song holds them), Oumbe, Ibexu (map `ibexu_map_seen`), Stone Wall (`stone_wall_seen`), Zhaze at the landing, harbour |
| I3 | `ig_cistern` 80 × 26, new (bible grid at 2x) | wading-line across the cistern (rows 6-7 shallows), drowned dead, cracked sewer (`cistern_sewer_seen`), ossuary ledger (`ossuary_ledger_read`), Ime (docile, `ime_dead`), ghoul warren, passage and barge landing as notes |

New: factions `patient`, `refugees`; monster `lanternWarden`; NPCs `ibexu`, `oumbe`, `zhaze`, `sirrip`, `umeja`,
`ig_scavengers`.
Departures: site moved east from -106.75 to -105.9 (bz_5_1 does not exist); I1 at the bible grid's size (40 × 11),
walls burned rubble (walkable); I2, I3 doubled so walls are 2 thick; cistern band shallows so the far rooms are
reachable. Not built: the song as leash and noise radius (Ruling 2), ash-ghosts on flame (Ruling 3), Ime's mercy
choice (Ruling 6), the return and the Barge (Ruling 5).

## Rulings (the user, 2026-12-05: all defaults)
1. The +3 gap: line at the door, not a wall. Recommend: Sirrip's warning text below L4 and no hard block; wardens refuse looters but pass the unarmed with a purpose.
2. Song as leash: any fight within earshot stops the choir. Needs a "noise radius" and a dusk timer in the area script. Recommend a flag-driven zone check (`choir_silenced`) over a new system.
3. Ash-ghosts "rise only against flame carriers": a torch or fire spell triggers. Recommend an item/spell tag (`fire`) checked on entry to the Burn at dusk; steel does little.
4. Factions: add `patient` and `refugees` (standing only), keep `lantern_order`. Recommend yes; Ibexu's goodwill as flags.
5. The return (fire, exodus, Quiet Return) and the Tier III Barge: out of scope, flags reserved. Recommend defer to a later plan.
6. Ime: Tier III mercy route (end hunger without fire). Recommend one scripted choice (offer a body from the ledger's ossuary), no new combat.
7. Footprint: 70 × 50 against a 64 slot. Recommend scale I1 to fit; the quarantine line and camp sit on the road outside the slot.
8. New froglok ghoul sprite: a fast froglok with claws. Recommend the `froglok-zombie` stand-in until budget allows a PixelLab animate.
