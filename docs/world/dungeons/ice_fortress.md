# Ice fortress
Status: ruled 2026-12-05 (defaults); built 2026-12-07. Was: draft (2026-11-30). Bible: `notes/bible/drafts/dungeons_highlands.md` "The Ice Fortress of the White" (The place, Whose water it is, History, Why the White broke, What it holds, The ruler and the court, Areas 1-3, What killing the White costs, The frost-heart, Talking the White down, The White's confession, Allies, Three ways through, Ties, Revisits, Art); `dungeon_ingouma.md` (the Judgement). Cited, not pasted.

Tier III-IV. Door: bz_8_7 [45,0], trail from `tsitnii` (Tsitnii at bz_8_7 [26,34]; OVERWORLD §4, §7). Site bz_8_7 [28,0] (§2). Open land L2; area 1 L6 (§6, gap +4: summit climb, cold the warning). Above the Frost Line: snow and glacier ground exist (§6 terrain table). Walked on the overworld (CLAUDE.md): area 1 is the climb and the cap's snout, an overlay on the slot's snow band; the Hold and the Court are inside the glacier and the summit, behind the Giants' Stair and the Long Stair, and are doors.

## Areas
Footprints are the bible's, in squares (unsure they fit the slot: Ruling 8). Levels: §6 (III 6-7, IV 8-10).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. The Frost Line | III (L6) | 80 × 60 | `ice_line` overlay on the slot (frozen forest, track, snout, gorge) | new | frost beasts, Rime clan (Hohima, ~400 in the warrens), Reeve Ari Naar and two surveyors, frozen travellers | snow-bridge over the gorge (two at a time); goblin raid on the reeve's camp; a whiteout (an hour, all hidden) |
| 1b. The Blue Warrens | III (L6) | not sized (tunnels too low for the tall) | `ice_warrens` (door: ice idol hall, snout) | new | Hohima, ice goblins, the Snow-Mother's idol | the sled-race or champion fight; the secret tunnel to the Garden |
| 2. The Giants' Hold | III (L6-7) | 70 × 60 | `ice_hold` (door: Giants' Stair `7`) | new | Queen Miiansra, ~70 giants, 3 children, forge-master, 4 wardens | the guest-rite; the calving wall; the cold-forge |
| 3. The White's Court | IV (L8-9) | 70 × 70 | `ice_court` (door: Long Stair top) | new | Mueluzhulu the White, rime-drakes, snow elementals, ~30 Kept (frozen) | the parley; the Garden of the Kept; the Breath-Well at dusk |

3 areas planned, plus the Warrens as a door off area 1 (bible calls it a secret exit of area 1; unsure it is its own map: Ruling 3). Reused: nothing in `places.yaml`. New tilesets (bible Art: nothing for snow or ice existed; ground now laid, tiles for fortress masonry and glacier interiors not).

Sub-areas (bible keys). 1: reeve's camp, frozen travellers, wolf wood, snow-bridge, Blue Warrens, Lodge's crevasse, Giants' Stair, frost line ring. 2: Great Hall, cold-forge, nursery, song-hall, calving face, Long Stair top, guard-post. 3: Court, Garden of the Kept, rime-drake roost, Cold Vault, elementals' walk, library, cornice, Breath-Well, eyrie; `W` warrens tunnel.

## Entrances and links
| From | To | How |
|---|---|---|
| `tsitnii` | 1 | track north up the Shield-River valley, four days (§4); forest killed by frost is the tell |
| 1 | 1b | the Blue Warrens' mouth at the snout (door), or a sneak's crevasse |
| 1 (Giants' Stair, `7`) | 2 | cut into the cap; wardens at the post |
| 2 (Long Stair, `6`) | 3 | the Long Stair; guards let guests pass |
| 1b (secret ice tunnel) | 3 | comes out under the Garden of the Kept (`W`); small folk only |
| 3 cornice | 1 | the fall for the desperate; a fight there can start an avalanche on the Frost Line |
| 1 | Lodge | the crevasse team: ties to the Ibrati Lodge (`ibrati_tomb.md`) |
| 3 | Eirenoumbe / Ingouma | talk links: the confession carried to Quxamba (`drowned_ingouma.md`, the Judgement; its Ruling 10), the courier's letter to the Red (`exeomo_mine.md`) |

Door tells (§6): Tsitnii farmers' talk of winter in summer; dead trees standing in ice; frozen mule-train at the track; Ari Naar's gauge-books. A party at L2-3 should read these and turn back.

## Three settings
Standing: ice giants (`ice_giants`), the Rime clan (`rime_clan`), the Ibrati Lodge (shared with Ibrati plan), the Barjiy crown via the reeve. The White is by its own price: safety (bible). Gained by deeds the bible lists: guest-rite passed, plan for the end of the winter (giants); Hohima's champion beaten or the White's word (Rime); thawed Kept (owe lives).

Cold is the dungeon's first enemy, before any monster (bible). Furs, fire, warm food, cloth under mail; metal armor burns skin. Without cold gear each beat costs (Ruling 1). That is a preparation fight: equal setting to combat and talking, not extra HP.

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | Frost beasts in the wood; goblin raid on the reeve's camp (night one). Fight from the camp's gauge-house, not the open snow. Cold gear decides first | Whiteout hides everything for an hour: pass the wood and the snout. The warrens' tunnels (small folk). Crevasse to the Lodge team's sketch | Reeve Naar (water, the line of 9990). Hohima: spoons, the Snow-Mother; the White's word cows her. Frozen travellers: thaw one for a story |
| 1b | Tunnels too low for the tall; goblins swarm. Armor king, but headroom | Secret ice tunnel to the Garden | Sled-race or champion fight for the Rime clan's loyalty; idol hall |
| 2 | Giants are the wall. 70 giants: do not. Calving face is a timing fight; harming the nursery makes every giant fight to the death | The guard-post lets guests pass: slip the Stair on a calving fall; the forge is quiet at the rest bell | The guest-rite: cold mead, a true story, the hall decides. Queen Miiansra: the frost-heart rite, a new country. Song-hall carvings; forge-master trades red iron for rime-tempered steel |
| 3 | The White in its winter is at full strength: epic. Weak after the Breath-Well at dusk. Drakes in the roost; elementals walk the court. Fight at the cornice starts an avalanche | Steal the Winter Scale from the Vault pillar (touching unprotected freezes a hand); thaw the courier; empty the library. Dusk at the Well | The parley: the White is starved for news. Hide the Ring scale under the tongue or declare it (only the second is respected). Letters in the library are proof. Confession needs the party to know of the pact or the drowning |

Ways through (all three per area): 1 cold gear and the gauge-house fight / whiteout and tunnels / the reeve and Hohima. 1b champion / secret tunnel / the idol and the White's word. 2 the Hold's wardens (not recommended) / calving fall and forge / the guest-rite. 3 the White at dusk or the roost / the Scale, the courier, the library / the parley and confession.

## What the White's fate does (bible)
Killing it floods Tsitnii's ford in a season and dries the rivers within two years; the ice giants die or wander; the Rime clan comes down hungry. The frost-heart serves four ends (keep the rivers with the giants' rite; give it to the Ring; sell to the Black Moon; give it to the Lodge), each closes others. Talking it down: three ways (carry its warning to the Red with the letter; ally it with the Lodge; a Barjiy pact via Reeve Naar). The confession is the third witness for Ingouma. Not built now: the cap-state worldwide effects, the flood, the Red's answer, Black Moon and Ring ends. Stub flags and a `cap` state variable (held, shrinking, gone).

## Reused
- Nothing in `places.yaml`. Snow ground, snow cliffs and glacier ice from the overworld pass (§6 terrain table).
- Tilesets `highland/`, `south/` below the snow line (bible Art).
- New tiles: glacier floor and walls (blue), frozen temperate forest, ice-block masonry, crevasses, interior of the Hold, the Court.
- Monsters kept: `drake`/`faeDrake` for rime-drakes (recoloured); `hillGiant`/`giantShade` stand-ins for giants (Fire giants are red: `fireGiant*` retint); goblins recoloured. `dragonLord` is the red; the White is a new entry.
- Flags: none exist.

## Monsters and NPCs
M = heroes for an even fight (`tools/tiers.js`: tier 1 .35, 2 .6, 3 1, 4 2, 5 3.5, 6 epic). Targets, not measured. "data" = new `monsters.yaml` entry on existing art. W1 fauna is reptilian (ruled 2026-11-29; AUDIT): the bible's frost wolves (`gray-wolf`) break that ruling (Ruling 2). Cold-resist is not in the data; wire it with the cold rule.

| Who | Id | Sprite (have / need: one line) | Target M |
|---|---|---|---|
| Frost beast (the "wolf wood") | `frostBeast` (data) | recast to a W1 reptile (`chokidai`/`guar` art, white tint). Need (optional): pale cold-adapted lizard-hound | 0.6 |
| Ice goblin | `iceGoblin` (data) | have `goblin`, white tint. Need (optional): white fur hood, blue lips, bone spear | 0.35 |
| Ice goblin champion, shaman | `iceGoblinChampion`, `iceGoblinShaman` (data) | have `goblinChampion`, `goblinShaman`, tint | 1 / 0.6 |
| Ice giant | `iceGiant` (data) | have `hill-giant` or `fire-giant` blue-grey tint. Need (optional): blue-grey, braided with icicles, mason's maul | 2 |
| Giant warden | `iceGiantWarden` (data) | have `fire-giant-armored` tint | 2 |
| Queen Miiansra | NPC / `iceGiantQueen` | have `fire-giant-king` tint. Need (optional): see ice giant, braided queen | 3 |
| Rime-drake | `rimeDrake` (data) | have `fae-drake-pl`, white-blue tint | 1 |
| Snow elemental | `snowElemental` (data) | have `fire-elemental`, tint white-blue or `steam-elemental`. Need: packed snow, ice-shard claws | 1 |
| Mueluzhulu, the White | `whiteDragon` (data, boss) | bible: PixelLab "Vox" (890bfe67) exists; not in `data/art.yaml`. Pull via `tools/pixellab-pull.js` (free) or stand-in `dragon-lord` white tint, scale ~3 (as `dragonLord`) | epic (tier 6) |
| Chieftess Hohima | NPC | have `goblin-warlord` tint | n/a |
| Ari Naar, surveyors | NPCs | have `farmer`, `old man` | n/a |
| Frozen Kept, Shefewule (courier) | NPCs / props | have `dragonborn-blue`, `warrior-woman`, `ambassador` in an ice block | n/a |
| Ibrati Lodge dead team | props | have `warrior-woman`, `hooded-knight` (frozen) | n/a |

Sprite needs: 0 blocking, 5 optional (frost beast, ice goblin, ice giant, snow elemental, the White if the pull is not in art), each with a stand-in above. Ice goblins and giants are tints of existing figures. Budget spent: ask before generating.

## Art (never create_character)
Props wanted, stand-in in brackets: figures frozen in ice blocks [statue + tint], Winter Scale in a clear pillar [crystal/chest], river gauge [pole/post], carved song-panels [rug/wall decor], Breath-Well shaft [pit], Snow-Mother idol [statue], ice sled [cart], calving wall [cliff tile, animated by event]. Gear: no new item art here (cold gear is items.yaml work, track `docs/magic`).

## Quests and flags
Proposed flags: `ice_reeve_met`, `ice_camp_held`, `ice_guest_rite`, `ice_hold_nursery`, `rime_champion`, `kept_thawed`, `winter_scale_taken`, `white_parley`, `white_confession`, `white_dead`, `frost_heart_taken`, `cap_held` / `cap_shrinking` / `cap_gone`. Quests: "The Reeve's gauge" (1), "Spoons" (1, recover lowland goods), "The Guest-Rite" (2), "The Kept" (3), "A warning to the Red" (3, ties `exeomo_mine.md`). Factions: add `ice_giants`, `rime_clan`; `ibrati_lodge` shared.

## Sims: tiers.js --enc, crawl.js, pace.js (≈ a day an area)
Once data exists (placeholders in angle brackets):
```
node tools/tiers.js frostBeast iceGoblin iceGiant iceGiantWarden rimeDrake snowElemental --n 24
node tools/tiers.js --enc ice_line/<raid> --enc ice_hold/<calving> --enc ice_court/<white>
node sim/crawl.js ice_hold ice_court --n 30 --party 3 --metrics
node sim/crawl.js ice_hold ice_court --campaign --party 3
node tools/pace.js ice_hold
node tools/pace.js ice_court
```
Area 1 is an overlay; check by `--enc` and walking; sweep doors only (Ruling 7). Add a cold run: same sweep with and without gear (`--set` for the cold rate once Ruling 1 lands). Targets: 1 cleared at L6 with cold gear and one rest; 2 by rite at L6; the White an epic fight at L9+, a parley at L7+. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps (overlay, 3 doors) - [x] data - [x] art (stand-ins; `ice-giant`, `the-white` in art) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-07)
| Area | Place | What |
|---|---|---|
| 1 | layout site `ice_fortress` 48 × 36, centre [-79.2, -17.5] (across bz_7_7 / bz_8_7), road from `tsitnii` | ice cap (glacier) with the Giants' Stair cut and the Warrens' mouth; snowfield; Shield-River from the snout, snow-bridge; reeve's camp (Ari Naar: rivers, flood, line, gauge-books, Barjiy pact); goblin raid at the gauge-house; frozen mule-train; wolf wood and a den (frost beasts); Lodge's crevasse (`ice_lodge_found`); goblins with a sled (docile; peace `rime_champion`, `ice_white_word`); frost line of 9990 |
| 1b | `ice_warrens` 40 × 24 | idol hall; Hohima (sled-race `rime_champion`, tunnel `ice_tunnel_known`); champion (docile, parley Hohima); clan (docile); spoils chest; spoons; secret seam (TN 12) to the tunnel up to the Court |
| 2 | `ice_hold` 80 × 24 (bible grid 2x; Long Stair cut to the top) | guard-post (2 wardens, docile, parley Miiansra, peace `ice_guest_rite`); Great Hall (Miiansra: guest-rite, the heart); cold-forge (Hoskelu), commission rack; nursery (docile); song-hall (`ice_song_read`); calving face (snow elementals) |
| 3 | `ice_court` 80 × 30 (bible grid 2x; Garden and Vault opened) | the Court (the White: news `ice_white_parley`, scale, word `ice_white_word`, confession `white_confession`, hold `ice_cap_held`); Garden of the Kept (Shefewule: thaw `kept_thawed`, letter `shefewule_letter`); roost (rime-drakes); Cold Vault (`ice_vault_seen`), Winter Scale pickup (`winter_scale_taken`); elementals' walk (docile, peace `ice_white_parley`); library (`ice_letters_read`); Breath-Well; eyrie; cornice (a drop to the Frost Line); warrens tunnel |

New: monsters `frostBeast`, `iceGoblin`, `iceGoblinShaman`, `iceGoblinChampion`, `iceGiant`, `iceGiantWarden`, `rimeDrake`, `snowElemental`, `whiteDragon` (tier 6, unplaced); factions `ice_giants`, `rime_clan`; goods `winter_scale`, `gauge_spoons`; tables `rime_spoils`, `cold_forge`; 6 NPCs.

Departures: area 1 48 × 36, not 80 × 60. Built 2026-12-19: the cold rule (rules.yaml `game.cold`; places `cold`, snow and ice ground 1; fur cloak, hood, mittens at Tsitnii). Not built: warm food and fire as warmth, cold-resist on monsters, whiteout, snow-bridge two at a time, calving timing, the White as a fight and weak at dusk, avalanche, frost-heart ends, cap state, the Red's answer, low tunnels for the tall, the Kept beyond Shefewule.

## Rulings (the user, 2026-12-05: all defaults)
1. Cold. No cold rule exists. Recommend: a `cold` stack per beat above the Frost Line, a flat rate, cut by cloth, furs, fire, warm food; metal plate adds a stack past a threshold; effect is recovery ticks, then stamina loss, never HP loss at first (PROVISIONAL, `CONFIG.provisional`). Shared with the melee track (OVERWORLD §6 `slip` question).
2. Frost wolves. The bible's wolves break the mammals-on-Uvue ruling. Recommend: recast as a reptilian "frost beast" on `chokidai`/`guar` art, white tint; keep the name `frostBeast`, not wolf.
3. The Blue Warrens. Recommend: a door map off area 1 (400 goblins is too many for an overlay), not sized now; stub the idol hall.
4. The White's fight. Recommend: a tier 6 boss at epic M, weakest at dusk after the Breath-Well; the plan funnels most parties to the parley or a theft; no fight needed for any quest flag except `white_dead`. Check the engine can model "weak at dusk" as a time-of-day state, else a pre-fight debuff.
5. Avalanche (cornice). Recommend: a one-shot event that strikes area 1 squares if a fight starts at the cornice; no hazard terrain; text and a state change.
6. Level gap +4. Recommend: keep (hard counter fine); tells at the door (list above) and Ari Naar telling the party plainly.
7. Overlay area 1 has no `crawl.js` sweep. Recommend: accept doors only.
8. Footprints exceed the slot. Recommend: keep, overlays may cross slot edges (§1a); pace sim decides.
9. The White's sprite. Recommend: pull "Vox" if not in `art/`; stand-in `dragon-lord` white until then.
10. Frost-heart and endings. Recommend: plan, do not build; stub the four ends as flags and build only parley, theft and thaw.
11. Cap state in the world. Recommend: a global `cap_state` flag drives snow overlay extent and the Tsitnii farm text later; not built now.
12. Dead-team Lodge ties and the Black Moon end touch plans not yet drafted. Recommend: stub as flags.
