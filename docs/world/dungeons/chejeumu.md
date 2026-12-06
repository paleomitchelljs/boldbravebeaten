# Chejeumu
Status: ruled 2026-12-05 (defaults); built 2026-12-05 (branch `chejeumu`). Was: draft (2026-11-30). Bible: no dungeon entry. Facts: `brief/data_cities.md` (Chejeumu, "New-New-Hero-Village", froglok, -66.25, -7.25, abandoned, ended by a raid); `drafts/part_ixiumu.md` and `cities_southeast.md` "Ixiumu" Exits (the Wet Road, "staging at the froglok ruins of Chejeumu and Omoumu"); `drafts/dungeon_ingouma.md` (Enggomo, "the first raid under Venril's banner", Assay salvage); `drafts/lexicon.md` (Muulau); `drafts/factions.md` Muulau (sarnak). OVERWORLD §1 D4, §6, §7. Everything below the facts is invented to fit them (Ruling 1).

Tier I-II. Door: bz_5_10 [16,61], trail (OVERWORLD §7); open land L3, area 1 L2 (§6, gap -1). Same slot as Ingouma [16,26]: Chejeumu is the staging stop on the Wet Road, the first stop out of Ixiumu or the last before the Reed Wall (Ruling 2). Walked on the overworld (CLAUDE.md): C1 is an overlay on the slot; C2, C3 are doors.

## Areas
Footprints are squares, mine (bible gives none). Levels: §6 (I 1-3, II 4-5).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| C1. The Landing and the Hero-Lanes | I (L2) | 56 × 40 | `chejeumu` overlay (froglok kit: domed ruins, reed dykes, a boat-slip) | new | sarnak raiders (a camp of ~10), a portage crew of Ixiumu boatmen (neutral), a bog alligator, ruin-scavenging frogloks | The portage: a barge hauled over the dyke while the raiders watch from the roofs |
| C2. The Hero-Hall (the fortress) | I-II (L3-4) | ~46 × 30 (now 28 × 9) | `sarnak_fort` | yes: redraw (AUDIT, D4) | warden, knights, brood-keeper, nests, eggs, the glyph stone | The hall of tusk-standards; the rope bridge; the warden |
| C3. The Gate Passage and the Flooded Cellars | II (L4) | ~36 × 30 | `chejeumu_cellars` (door: C2 passage `x`, "far below") | new | drowned store-rooms, the raiders' loot-cache, a froglok tomb-niche, eels | The cache: what the raiders took from the Wet Road barges |

3 areas planned. Reused: `sarnak_fort`, its tileset `lakeland`, the three encounters, the warden's coffer and nests. New: `chejeumu` overlay, `chejeumu_cellars`.

## Entrances and links
| From | To | How |
|---|---|---|
| `ixiumu` trail | C1 | the Wet Road: river landing and portage (bible); on foot, the trail at bz_5_10 [16,61] |
| C1 | Ingouma | the Wet Road on north: causeway landing at Ingouma area 1 (E), `drowned_ingouma.md` |
| C1 | C2 | the two fortress doors, W and E (`sarnak_fort` `W`, `E` -> bz_5_10 `Q`, `R`) |
| C2 | C3 | the gate passage under the rope bridge (`x` props: "the gate passage, far below") becomes a stair down |
| C3 | C1 | the old water-gate: a flooded culvert out to the boat-slip. Swim, short. Opens from inside |

## Three settings
Standing: sarnak raiders (`sarnak_raiders`, new faction), Ixiumu boatmen (`ixiumu`, existing standing). Gained by: portage guarded, a barge returned, the glyph stone read to the sarnaks (talk), the warden spared.

Raiders are not mindless. Bible hook (Muulau): sarnak of the Free Cities are heavy arms and old speakers. These are a free company hired to take what comes down the Wet Road (Assay salvage barges), paid in the lot. Plan assumes that; see Ruling 3.

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| C1 | Raiders on the dyke-tops and roofs; fight from the lanes, not the open slip (they have the height). Armor wins in the lanes, loses on the slip | Dusk and the portage noise cover a walk along the north reed dyke; the raiders drink at the boat-slip | Raider sergeant trades passage for a barge-share, or news; boatmen will hire an escort (Tier I quest) |
| C2 | Two halls and a bridge: one rank at a time on the bridge, a bridge-cut drops the far side. Warden + knights: Tier II | Nests: sarnaks sleep by the eggs, the brood-keeper wakes to sound. Brazier-dark routes; the coffer is unwatched at the east wall | The warden holds a parley if the party carries a truce-token or says the glyph-stone's names; the stone `i` is the key (Ruling 4) |
| C3 | Eels and drowned store-rooms: swim and fight in water (Ruling 5); the cache guard is the raiders' second rank | The culvert is the way in and out; no one posts there | Warden or sergeant opens the passage for a deal; the froglok niche has a name to return (Ingouma standing, a Wall of Names tie) |

Ways through (all three per area): C1 the sergeant's deal / north dyke at dusk / fight in the lanes. C2 parley at the stone / nests and east wall / bridge fight. C3 the warden's leave / the culvert / the cache guard.

## Reused
- `sarnak_fort`: keep halls, bridge `b`, braziers, nests `e`, coffer `X`, warden `k`, encounters `hall`, `brood`, `warden` (flag `sarnak_warden_dead`). Redraw bigger (hall each block, a wall-walk, a gate court). Stairs `W`, `E` to C1; passage `x` becomes the stair to C3.
- Glyph stone `i` (flag `read_sarnak_glyphs`, text ties sarnaks to the Suracayl): contradicts the bible (the temple people are Ntaba and the lizard script is the First Slain's; no sarnak split). Retire or recast (Ruling 4). The flag is read by `npcs.yaml` topics; not edited here.
- Quest `sarnak_scouts` (Hollis, `npcs.yaml`): redraw to the portage (Tier I): Ixiumu boatmen, not a town.
- Tileset `lakeland` serves C2, C3; ruin walls on C1 from `w1/` marsh and `jungle/` water edges (Ingouma Art, shared).

## Monsters and NPCs
M = heroes for an even fight (`tools/tiers.js`: tier 1 .35, 2 .6, 3 1, 4 2). Targets, not measured. Existing `sarnak` is tier 3 and `sarnakKnight`/`sarnakWarden` tier 4: too high for a Tier I-II ruin (Ruling 6). "data" = new `monsters.yaml` entry on existing art.

| Who | Id | Sprite (have / need: one line) | Target M |
|---|---|---|---|
| Raider (spear, scout) | `sarnakRaider` (data, from `sarnak` stats cut to tier 1-2) | have `sarnak-figure`, tint | 0.35-0.6 |
| Raider sergeant | `sarnakSergeant` (data) | have `sarnak-figure` at 1.08 | 1 |
| Sarnak knight | `sarnakKnight` | have; retier to II | 1 |
| Brood-keeper | `sarnakBroodkeeper` (data) | have `sarnak-figure`, tint | 0.6 |
| Warden | `sarnakWarden` | have `sarnak-figure` at 1.2; retier | 2 |
| Bog alligator | `alligator` | have | 1 |
| Cellar eel | `giantEel` (data, shared with Ingouma) | need (optional): a giant black eel; stand-in `alligator` tint, scaled | 0.6 |
| Ixiumu boatmen, portage crew | NPCs | have `froglok`, `froglok-plain` | n/a |
| Eggs, nests | props | have `egg_nest` | n/a |

Sprite needs: 0 blocking, 1 optional (eel, shared with Ingouma), stand-in above. Sarnak skeleton and ghost sheets exist (`sarnak-skeleton`, `sarnak-ghost`): optional for a tomb-niche guard, no animation spend.

## Art (never create_character)
Tilesets in hand: `lakeland`, `w1/`, `jungle/`. New props wanted, stand-in in brackets: froglok domed ruin [rubble], boat-slip [dock], portage rollers [barrels], reed dyke [wall], tusk standard (have `tusk_standard`), tomb niche [standing_stone]. No new animation.

## Quests and flags
Exist: `sarnak_warden_dead`, `read_sarnak_glyphs` (Ruling 4), quest `sarnak_scouts` (redraw). Proposed: `portage_done` (C1), `raiders_parley` (C2), `chejeumu_cache_taken` (C3), `chejeumu_cleared` (warden dead or parley). Quest proposed: "The Portage" (C1, Tier I). Faction proposed: `sarnak_raiders` (Ruling 3).

## Sims: tiers.js --enc, crawl.js, pace.js (≈ a day an area)
Once data exists (placeholders in angle brackets):
```
node tools/tiers.js sarnakRaider sarnakSergeant sarnakKnight sarnakBroodkeeper sarnakWarden --n 24
node tools/tiers.js --enc chejeumu/<dyke> --enc sarnak_fort/hall --enc sarnak_fort/warden --enc chejeumu_cellars/<cache>
node sim/crawl.js sarnak_fort chejeumu_cellars --n 30 --party 3 --metrics
node sim/crawl.js sarnak_fort chejeumu_cellars --campaign --party 3
node tools/pace.js sarnak_fort
node tools/pace.js chejeumu_cellars
```
C1 is an overlay: check by `--enc` and walking (as `high_road_pass.md`). Targets: a party of 3 at L2 clears C1 by lanes without a rest; C2 at L3-4 with one rest; C3 at L4. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps (C3) - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-05)
| Area | Place | What |
|---|---|---|
| C1 | layout site `chejeumu` (bz_5_10), stamp marks | Sergeant Ghurr (passage 15 gold, `raiders_parley`), portage crew (`portage_asked`), froglok scavengers, bog alligator, culvert `ч` <-> C3; gate/jetty/camp raiders docile, patrol hostile; all retiered to `sarnakRaider`/`sarnakSergeant` |
| C2 | `sarnak_fort` "The Hero-Hall" (map kept, 27 × 9) | hall: 2 raiders + sergeant; brood: `sarnakBroodkeeper`; warden docile, parley `sarnak_warden` (stone topic -> `raiders_parley`); stone recast as froglok hero-stone (flag `read_sarnak_glyphs` kept); stair `D` -> C3 |
| C3 | `chejeumu_cellars` 30 × 18, new | cache (`chejeumu_cache_taken`), tomb-niche (`chejeumu_niche_read`), eels (`giantEel`, alligator art), culvert out |

New: faction `sarnak_raiders` "The Wet Road Company"; monsters `sarnakRaider`, `sarnakSergeant`, `sarnakBroodkeeper`,
`giantEel`; NPCs `raider_sergeant`, `sarnak_warden`, `portage_boss`, `froglok_scavengers`.
Departures: C2 not redrawn bigger; knight and warden not retiered (warden is talked to, not fought, by default).
Not built: wading/swim terrain (Ruling 5, engine ask), the portage set-piece, the bridge cut, quest "The Portage",
`old_wound` topic (still says Suracayl; quests later), `sarnak_scouts` quest redraw.

## Rulings (the user, 2026-12-05: all defaults)
1. Bible gap. No dungeon for Chejeumu; it is a ruin and a Wet Road stop. Default: keep it, small (3 areas), a Tier I-II stop between Ixiumu and Ingouma; add a short bible entry later.
2. Site. AUDIT puts Chejeumu at [16,61] and Ingouma at [16,26], one slot, 35 squares apart. Default: keep, the trail runs north from Chejeumu to Ingouma's landing.
3. Why sarnaks. Bible: Muulau sarnak are old-speech heavy arms; none raid. Default: a hired free company working the Wet Road for salvage and smuggling (ties to the Assay-salvage raids), `sarnak_raiders` faction, recruitable talk route.
4. Glyph stone. Its text (sarnak and Suracayl one people) contradicts the bible. Default: recast as a froglok hero-stone with the Chejeumu dead's names (a Wall of Names tie); retire `read_sarnak_glyphs` and its topics at 3.x.
5. Water. Only `shallows` (cost 1) and `deepWater` (no walk) exist. C3 and Ingouma need wade depths. Default: add `wading` (cost 2, no heavy-plate drowning) and `swim` (armor penalty) as terrain; one rule shared with Ingouma.
6. Retier. Existing sarnaks are tier 3-4 on a Tier I-II ruin. Default: new `sarnakRaider`, `sarnakSergeant` below; keep knight and warden but retier to 2-3 with the HP/armor tuned, not single-monster hacks.
7. Footprints. Mine, not the bible's. Default: keep, pace sim decides.
8. Overlay sweep. C1 has no `crawl.js` sweep. Default: sweep doors only.
