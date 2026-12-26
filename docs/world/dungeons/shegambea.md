# Shegambea
Status: ruled 2026-12-05 (defaults); built 2026-12-07. Was: draft (2026-11-30). Bible: `dungeons_dead.md` "Shegambea" (areas 1-3, "Venril Sathir", "The Audience", "Serving Venril", "Ishamar the Clearer", "The curse", "Freeing the wolves", "The Compact", "Three ways through", "Ties", "Revisits", "Art"); `cities_north.md` Sozhozengo ("The Shegambea Inheritance"), Numbagagu (East Road). Dates: none used.

Tier III-IV. Door: bz_2_8 [48,29], road `muzhelula` (OVERWORLD §4, §7; road ends at the door). Marches (OVERWORLD §3: ruin props Izhu, Esheumu). Open land L2, area 1 L6 (§6; gap +4, "a known horror"; hard counter kept). Tell at the door: the Quiet Road's litters and singing, a Lantern Order watch camp counting them, Muzhelula's bounty hunters' bones, wolf-howl from the hills at dusk, Venril's name on every lip.

Settlement rule (CLAUDE.md): Shegambea is a ruined city walked on the overworld itself: the Wolf Wards and the City of the Nine Sacks are overlays on the slot (walls, streets, gates; the nine rings as wall stamps); the Green Hall interior and the Fever Gardens are door maps (Petition Gate stair, Quarry Scar drains). No picture stands for the city.

## Areas
Levels: §6 (III 6-7, IV 8-10). Footprints are the bible's (Ruling 6).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. Clearance Road and Wolf Wards | III (L6-7) | 90 × 64 | `sg_wards` overlay on bz_2_8 (jungle hills on marble; outer wall is the curse line) | new | about 60 werewolves (pack placed 8-10), Quiet Village dying and dead, Lantern watch camp, Sozhozengo scouts, Muzhelula hunters | Moon Night (wolves are men); the Wall of Names (Garrison chapel); the Quiet Road procession |
| 2. City of the Nine Sacks | III-IV (L7-8) | 80 × 72 | `sg_city` overlay (nine rings; ruined walls under streets) | new | about nine thousand dead (placed: market, terraces, 10-12 bone-knights), Governor Zhaneyumba, Marshal Kazhoewu, scavengers who failed the customs | Market of Nothing; Ossuary Terraces at dusk; Quarry Scar; the Marshal's duel at the First Wall |
| 3. The Green Hall | IV (L8-9) | 64 × 52 | `sg_hall` (door: stair inside the First Wall) | new | Venril, court (dead servants, Marshal's bone guard), Asmshara and 40 dying, envoys, Jabiku (reporting) | the Audience; the empty Throne; the Hospice |
| 3f. Fever Gardens | IV (L8) | 40 × 24 | `sg_gardens` (door: stair under the Hall; drains from the Quarry Scar) | new | fungus beds, sealed jars, bone guard, the court's gardeners | steal or burn the mother-culture; Venril knows who |

4 areas (3f carved from bible area 3). Nothing built; all new.

## Entrances and links
| From | To | How |
|---|---|---|
| `muzhelula` road (south; Izhu beyond) | 1 | bz_2_8 [48,29]; the Clearance Road gate (map 6) |
| West road to Ighumu (map 1) | 1 | the road the cleared took; Pardon bearers come this way |
| River landing (map 2) | 1 | the River Gate; Ishamar's log; the way the Mulongas left |
| 1 Petition Gate (map 9) | 2 | weapons peace-bound; customs apply |
| 1 outer wall | 2 | wolves cannot cross; living can climb at night (loud) |
| 2 Ninth Wall breach (map 7) | 2 / 3f | unrepaired ram-breach: skips the Petition Gate; drains from the Quarry Scar run to the Fever Gardens |
| 2 First Wall gate (map 6) | 3 | stair; Marshal's duel: his Right walks the winner in unhindered |
| 3 stair down (map 7) | 3f | cut through ossuary rock |
| 3f drains (map 8) | 2 Quarry Scar | the sneak's way in and out |

## Three settings (per area; allies and standing)
Standing: Venril's court (new group `venril_court`; ranks Guest, Hand of the Quiet, Keeper of the Long Peace), the pack (Ishamar; Betiran's zealots), Muzhelula (`emagad`, bounty), the Lantern Order (`lantern_order`; enemy of the court), `grave_cult`, the Hegemony, Sozhozengo (Crown, Returners), Free Lizards, the Black Moon (Thiwe, hidden). Serving Venril earns the enmity of the Lantern Order, the Hegemony, the Ibrati Lodge and the Black Moon. Customs of the city: enter by the Petition Gate, weapons peace-bound, greet the dead, take nothing from the ossuaries, leave by dusk or be the Governor's guest. Break one: the street turns.

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | Wolves need silver and a plan; the Garrison is a hard assault at III. Fight at the outer wall: they cannot cross it. Day: wolves sleep in the Garrison. Night: they hunt everything inside the wall | Rain dulls smell; ossuary lime masks the living; the Burned Quarter has cover; the River Gate is quiet | Sergeant Dip, Ishamar (log, the Pardon), Betiran (a zealot, hostile), Quiet Village (Thiwe is turned), the Lantern camp. Moon Night: they are men, drink, pray, quarrel; Ishamar answers anything |
| 2 | The dead are many, slow and frail alone; armor carries the day. Break a custom and a street fights; the Marshal at the First Wall by duel, one to one | Walk the dead cadence (slow, no light, no audible breath); the Ninth Wall breach and the drains skip the Gate; hoards are pointed out only to the polite | Customs; the Governor (a Compact over a wider war); Market of Nothing memories (a hoard from 9725); hand a Pardon bearer's name; Marshal's Right needs no talk |
| 3 | Storm the Hall at Tier IV: Venril (plague and death magic), court around him; he re-forms at the Register (Far House) within a month unless it burns. Not required | The Court is watched by the dead; the Gardens' stair is behind the Hospice | The Audience (below). Asmshara and Zhaneyumba are won by his own words in front of them |
| 3f | Bone guard in narrow beds; fungus spores (hazard) | The drains and the breach; steal or burn the jar | Asmshara learns what the Gardens are for and leaves him |

Ways through: 1 fight at the wall (then silver) / rain and lime / the Pardon. 2 duel the Marshal / dead cadence / the Governor. 3 storm / Gardens drain / the Audience. 3f burn (sneak) / take the culture (a weapon or a cure) / expose it to Asmshara.

## The Audience
Topic encounter (scripted; no AI): Venril answers truthfully and never ends in anger. What moves is his regard, not his patience. Each objection (dead didn't choose; plague; peace ends growth; you were a sacker (needs the Ledger, `ngoumigami.md` `knows_ledger`); your own people left you (needs Letters of 8896, `knows_letters_8896`); tyrant; the dragon won't obey (needs Xalgoz's reading)) raises or lowers regard. Regard gates three ranks:

| Rank | Earned by | Gives |
|---|---|---|
| Guest of the Green Hall | one audience | safe conduct; the dead greet the party by name |
| Hand of the Quiet | one service (escort a Quiet Road, guard Jabiku's dig, carry a letter to Quxamba) | the court's trainers; Market's best memories; the wolves will not hunt the party |
| Keeper of the Long Peace | a great service (the Register, the name, the bones) | confidence; the curse lifted or kept; a retinue of dead for one battle; "when you die, you may stay" |

Third request: a sealed jar carried into a city; the party may learn what is in it. Venril: a Tier IV fight and a reasoning set-piece in one, he is the north's best talker.

## The wolves and the Compact
Freeing the wolves, five roads (bible): the Pardon (carry a copy of the Wall of Names to Ighumu; a household head speaks it at the River Gate; Elder Zhane Mulonga frees Ishamar); Venril's release; Moon Night kill (silver, Ishamar as a man: curse breaks, they die as men); lead them against Venril (needs trust and a promised Pardon); Betiran's way (the Black Moon breaks his leash; fifteen zealots loose). The Compact (Governor's seal, Venril's consent, Sozhozengo's charter, the pardoned wolves; quarrying stops) is the talker's endgame: a flag chain, a revisit hub, not planned in this pass beyond the flags.

## Reused
Nothing built. Art (data/art.yaml): `werewolf` (the pack; no monster yet), `venril`, `jabiku`, `lizardfolk-skeleton` (the city's dead stand-in), `spectre` (Zhaneyumba stand-in), `shadow-knight` (Kazhoewu stand-in), `knight`/`lizardfolk-knight` (Emagrip steel), `skeleton-lizard` (data art key). Monsters: `venril` (data: tier 5, level 4, staff and arcane, faction `suracayl`; the old temple's boss; re-tune), `skeleton`, `mummy`, `revenantKnight` (data: `shadow-knight`, tier-like; the Marshal and bone guard stand-in), `spectre`. Tilesets: `jungle/` and `w1/` jungle hill, slope, cliff (wards); `temple/` (city, Hall, drains; court walls, paving, dais); `citadel/` (Garrison). New: marble terraced city in rain, fever-garden beds. `ART.md`: walls in rain (C, 10).

## Monsters and NPCs
Target M as before (1 tier-3, 2 tier-4, 3.5 tier-5). Proposed, unrun.

| Who | Id | Sprite (have / need) | Target M |
|---|---|---|---|
| Werewolf | `werewolf` (data, new; pack `werewolfPack`; silver wounds past healing; sleeps by day, hunts inside the wall at night) | have `werewolf` | 1.5 |
| Sergeant Dip | NPC / mini-boss | have `werewolf` tinted | 2 |
| Ishamar (wolf) | boss | need: werewolf captain, bronze sun gorget, torn left ear. Stand-in `werewolf` scaled, tinted | 3 |
| Ishamar (Moon Night man) | NPC / duel | need: lean human of forty, shaved head grown out, branded forearm. Stand-in `knight` | 1 |
| Betiran's zealots | `werewolfZealot` (about 15) | have `werewolf` | 1.5 |
| City dead | `cityDead` (`skeleton`/`mummy` base; customs-bound, hostile only after a breach) | need: rain-soaked dead lizardfolk, dark soft hide over bone, faded robes. Stand-in `lizardfolk-skeleton` | 0.6 |
| Marshal Kazhoewu | duel boss | need: skeletal lizard knight, green-bronze scale, halberd. Stand-in `shadow-knight` | 2 |
| Bone guard | `boneGuard` (`revenantKnight`/`skeleton`) | have `shadow-knight` | 1 |
| Governor Zhaneyumba | NPC (ghost) | need: translucent lizardfolk governor, green sash, rope mark. Stand-in `spectre` or `sarnak-ghost` | n/a |
| Asmshara | NPC | need: grey-robed human healer, burn-scarred hands. Stand-in `thief` or a healer figure | n/a |
| Thiwe | NPC | have elf art (none placed; stand-in human) | n/a |
| Venril | final boss | have `venril` | 4 (one-to-one tier 5; he re-forms) |
| Hospice dying, envoys | NPC | existing lizardfolk/human art; Quxamba's ghoul herald (stand-in `lizardfolk-skeleton`) | n/a |

Sprite needs: 5 new (Ishamar wolf, Ishamar man, city dead, Kazhoewu, Zhaneyumba) + Asmshara; all with stand-ins. Props: Wall of Names, Petition Gate, empty green-marble throne, Quiet Road litters, fungus beds, sealed jars, siege works. Budget: spend little; no `create_character`.

## Art (never create_character)
Tilesets above. Props per above [altar, arch, column, locked door, book]. No animation.

## Quests and flags
Proposed flags: `sg_audience_done`, `sg_regard` (low/mid/high), `sg_rank_guest`, `sg_rank_hand`, `sg_rank_keeper`, `sg_pardon_given` (count), `sg_ishamar_freed`, `sg_ishamar_killed`, `sg_compact_signed`, `sg_gardens_burned`, `sg_culture_taken`, `sg_marshal_beaten`. Quests, one line: "Ngazhewa's key" (carry a Returner's key to a house in the city and report; Sozhozengo); "Scout Shegambea" (Queen Iisharna); "The king's letters" (Patient, from the sealed wing; Sozhozengo); "The Pardon" (Wall of Names to Ighumu); "Moon Night" (end the wolves or free them).

## Sims: tiers.js --enc, crawl.js, pace.js
```
node tools/tiers.js werewolf werewolfZealot cityDead boneGuard venril --n 24
node tools/tiers.js --enc sg_wards/<pack> --enc sg_city/<street> --enc sg_hall/<court>
node sim/crawl.js sg_wards sg_city sg_hall sg_gardens --n 30 --party 3 --metrics
node tools/pace.js sg_wards ; node tools/pace.js sg_city ; node tools/pace.js sg_hall
```
Target: a party of 3 at L6 can sneak 1 and 2, not storm them; at L8 clears the Garrison with silver and armor; Venril at L8-9 with 4 not swept. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps (overlay, 2 doors) - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-07)
| Area | Place | What |
|---|---|---|
| 1-2 | layout site `shegambea` (bz_2_8), 36 × 44, centre [-73.9, 9.85] (bible -73.75, 10.25: bz_2_8 is the map's east edge and holds Ighumu) | Lantern camp (Isandu: when Moon Night is, gardens); Quiet Villages (Thiwe: Patient token, Black Moon secret); outer wall (curse line), River Gate west (road), Clearance gate south (road from `muzhelula`); wolf runs; Burned Quarter; hunters' bones; Garrison (pack asleep, parley Ishamar: his topics need `moon: full, night: true` (calendar) and set `sg_moon_night`, the peace flag), Wall of Names (`sg_names_seen`); Ninth Wall: Petition Gate (customs: `sg_customs_known`), Market of Nothing (trader: `governor_seal`), terraces and a street (docile; peace `sg_customs_known`), Quarry Scar drain to the Gardens, 9725 breach, Governor's House (Zhaneyumba: customs, guest, compact); First Wall: Marshal (docile, parley Kazhoewu: Right `sg_marshal_right`, `sg_guest`), stair to the Hall |
| 3 | `sg_hall` 80 × 26 (bible grid 2x; wing doors added) | Court of Audience (Venril: peace, fever, Hegemony, heir, serve, Register); empty throne; Hospice (Asmshara, the dying); bone guard barracks and coffer; Envoys' Gallery (Quxamba's herald, Jabiku's chair); Archive of the Dead; stair down. Court and guard docile; peace `sg_guest` |
| 3f | `sg_gardens` 40 × 24 | fungus beds, gardeners (docile), bone guard at the jars, mother-culture (`sg_culture_taken`), drains up to the Quarry Scar |

New: monsters `werewolf` (tier 3), `cityDead` (2), `boneGuard` (3); goods `governor_seal`, `mother_culture`; 10 NPCs. Venril's court as `ntaba` (no `venril_court` group); Ishamar's pack as `wilds`; no `emagad` group (bounty not built).

Venril (the user, 2026-12-26): always in the Green Hall, any hour; no gate on the Archive. The wards and Garrison are on the overworld, so Moon Night (`moon`, `night` on Ishamar) stands.

Departures: overlay 36 × 44, not 90 × 64 plus 80 × 72; seven middle walls one rubble ring. Not built: day/night (wolves hunt at night only), the Audience's regard and ranks, Pardon count and freeing the wolves, customs broken by acts (taking, arms, dusk), Marshal's duel as one-to-one, burning the gardens, Venril as a fight, Sozhozengo's quests.

## Rulings (the user, 2026-12-05: all defaults)
1. Gap +4 at a start (OVERWORLD §6): the tell is the Quiet Road, the Lantern camp, bones on the road. Recommend accept; a L2 party gets no further than the Quiet Villages and the camp unless it sneaks.
2. **Ruled: a calendar (PLAN 5.0) (the user, 2026-11-30).** Moon Night: the game has no calendar (check `src/game` before building). Recommend a scripted night: a flag set by resting at the Garrison chapel or a fixed night counter, until a calendar exists.
3. **Retier waits (the user, 2026-11-30).** Venril as the final boss: data `venril` is tier 5, level 4, a placeholder from the old temple. Recommend re-tune at tier 5 / L8-9 and keep his re-forming a dialogue fact (unless the Register burns) with no respawn code.
4. Werewolf: new `werewolf` monster (art exists), silver only past healing, curse not contagious. Recommend yes; the curse is a sentence, no infection rule.
5. Pardon and Compact depth: a flag chain for the Pardon (count) and one Compact flag. Recommend flags and dialogue only; revisit hub (living settlers, market) deferred.
6. Footprints (90 × 64, 80 × 72, 64 × 52, plus 40 × 24) v the slot: wards and city are overlays scaled to bz_2_8; Hall and Gardens door maps at bible size. Recommend that.
7. Fever Gardens as its own door map (`sg_gardens`), carved from the bible's area 3. Recommend yes; keeps the Hall a talk space.
8. Ties to Ngoumigami and Ritromgago: Ledger and Letters are knowledge flags read here; Jabiku reports in the Hall (before `ritromgago_done`, so there is no conflict with his recruit). Recommend flags only; no cross-dungeon quest in this pass.
