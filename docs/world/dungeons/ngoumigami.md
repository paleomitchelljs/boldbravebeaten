# Ngoumigami
Status: ruled 2026-12-05 (defaults); built 2026-12-07. Was: draft (2026-11-30). Bible: `dungeons_dead.md` "The Sunken Library of Ngoumigami" (areas 1-3, "Xalgoz", "Allies", "The Examination", "Three ways through", "What becomes of the name", "Ties", "Revisits", "Art"); `cities_west.md` Muulautlu (the base). Dates: none used.

Tier III throughout. Site: overlay on bz_7_1, centre moved to [-109.3, -13.7] (was -108.9, -12.75: the stamp would lie over Muulautlu's plan); road from `muulautlu` (OVERWORLD §7; the site was moved in 3.1 so Muulautlu's cell lies outside its west wall, §2). Open land L2, area 1 L6 (§6; gap +4, near Iitanii (2)). Hard counter, kept (OVERWORLD §6). Tell at the door: the Watch post turns back anyone without the Muulau seal, an old bell tolling in the wind, looters' bones on the coast track. The spectres of the dropped island (D5) live in the Plague Layer.

Settlement rule (CLAUDE.md): the Dune Town is half-buried ruin walked on the slot (overlay on dune ground, no map); the Strata and Far House lie underground behind surface mouths (Colony Shaft, Sink, Sea Cave).

## Areas
Levels: §6 (III 6-7). All three areas 6-7; the Sealed Stack the hardest III ground in the west. Footprints are the bible's (Ruling 4).

| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
|---|---|---|---|---|---|---|
| 1. The Dune Town | III (L6) | 72 × 48 | `ng_dunes` overlay on bz_7_1 (dune terrain; buried wall tops, glass field, tracks, tide steps) | new | Warden Sambuuz and 12 Watch spears, Burynai glass-diggers, a Skorpikis nest, the Hourglass (dune wyrm), Jorab's looters | the sandstorm (bell tolls; hides sneaks; brings the Hourglass up); the Sink collapse |
| 2. The Strata | III (L6-7) | 60 × 60 | `ng_strata` (door: Colony Shaft head, or Sink, or Sea Cave) | new | the colony's dead (Oruuth), dried keepers by Keeping layer, scholars' ghosts, spectres in the Plague Layer, Ghaaza | Plague Layer (fever dust); Drought Layer (cistern); Siege Layer (besiegers facing in) |
| 3. The Far House and Sealed Stack | III-hard (L7) | 80 × 56 | `ng_house` (door: the stair at the Strata's foot) | new | shelf-wights, scholars' ghosts, Ewulonga, Xalgoz | the Hush; the Kingless Ward; the Copying Room; the Examination |

3 areas. Nothing built; all new. The Dune Town fits the slot at 72 × 48 within bz_7_1 (64 squares) only scaled (Ruling 4).

## Entrances and links
| From | To | How |
|---|---|---|
| `muulautlu` trail (inland, two days' walk) | 1 | bz_7_1 [54,3] past the Watch post (map 1) |
| coast track from Edhavab | 1 | looters' camp (map 8): the other road end |
| 1 Colony Shaft (map 5) | 2 head | winch and ramp; Sambuuz allows with the seal, or a promise to bring the colony's bones up |
| 1 Sink (map 7) | 2 gallery 4 | a dune that drops; fighting near it collapses it (forced, loud, lands mid-Strata) |
| 1 Sea Cave (map 9, low tide) | 2 flooded foot | swim; the Burynai know it |
| 2 shaft's flooded foot | Sea Cave | shared water |
| 2 ramp's end | 3 | the stair; the Strata's legs end at the Far House roof |
| 2 central shaft | 2 lower legs | the fast way, and loud (wakes the Plague Layer) |

## Three settings (per area; allies and standing)
Standing: Muulau (`muulautlu` ruler Silvenggaawu; new group `muulau_watch`), Burynai (group), the looters/Assay (Jorab's chit drawn on Edhavab's Assay house; `hegemony_traders`-adjacent), the Far House (a friend-of-the-Far-House standing from freed ghosts). Scholars' ghosts each hold an unfinished book: finish one (carry a missing volume up, read its last page aloud, or carry a copy to Muulautlu) and the ghost goes, leaving a gift. Seven freed: shelf-wights let the party pass in silence.

| Area | Combat | Sneaking | Talking |
|---|---|---|---|
| 1 | Watch spears (armored, in good order) at the post; Burynai are trade, not fight; Skorpikis nest in a buried house (cramped, poison); looters over the ridge. The Hourglass is a set-piece beast: fight on the glass field, not the dunes (footing) | Sandstorm hides sneaks; dunes hunt by footsteps: walk the tracks and the hard paving; the Sink and Sea Cave skip the Watch | Sambuuz: bring up the colony's dead and Muulau's standing rises; Burynai lead the Hourglass off with a goat and a drum, and know the Sink and Sea Cave; Jorab's chit says who buys |
| 2 | Colony dead under Oruuth ignore the party unless a book is carried up; dried keepers in narrow streets (armor, no room to swing); spectres at Tier III are re-tiered (Ruling 2): `tiers.js` | Dead cadence: slow, no noise; central shaft is the loud way; the Sink drops in mid-leg and skips legs 1-3 | Ghaaza (best ally: bring Muulau's burial rite, she leads the colony to it); Oruuth laid by the rite; ghosts' books; the Plague Layer is not talked, it is carried out (fever) |
| 3 | Every fight wakes more shelf-wights, a few then aisles; a fight in the Sealed Stack burns books (lose loot, lose Xalgoz's regard); Xalgoz: ward magic and the scale's dragon-sense. Fight is the worst way | The Hush favours sneaks; the Sink and Sea Cave bring you here quiet; lifting the Naming Leaf or finding the Register is a sneak's job; Ewulonga never stops watching | The Examination (three questions, scripted); Ghaaza and the freed ghosts; Ewulonga turned by Venril's order or the Ledger's last page (emptied cities); Muulau's custody for Xalgoz |

Ways through: 1 fight / sandstorm and the Sink / Sambuuz and the Burynai. 2 fight the dead / dead cadence / Ghaaza and the rite. 3 fight (costs the library) / the Hush / the Examination.

## The Examination
A scripted topic encounter (no AI). Three questions: who ended Mujumbua; why the east left; who sold the name. Answers are documents found here (Ledger of Sathir, Letters of 8896, Slaying Account), set as knowledge flags. Wrong answer costs his patience; a guess costs more than "I don't know". Pass: the stacks are open, the Concordance is carried out on request, the name is theirs to ask for.

## Kingless Ward
A line no crowned head may cross. Ruling 3: gate by a flagged carried item (`regalia`), not party membership, so the ward is real only if the party carries sorcerer-king regalia or the Hegemony's rank-marks; the Dragonborn lord follower (§8; name to come) is not crowned unless the user says so. A Venril agent would be turned at the line.

## Reused
Nothing built. Art (data/art.yaml): `xalgoz`, `venril` (the Register's voice, no sprite needed), `sarnak`, `sarnak-figure` (the Watch, Sambuuz), `sarnak-skeleton` (colony dead), `sarnak-ghost` (scholars' ghosts, Ghaaza, Ewulonga stand-in), `spectre` (Plague Layer), `skorpikis`, `skorpikis-pale`, `burynai`, `burynai-warrior`, `lizardfolk-skeleton` (dried keepers, stand-in), `thief` (Jorab's looters). Monsters: `spectre` (data: faction `grave_cult`, level 15, scythe, wail; re-tier), `sarnak`/`sarnakWarden` (Watch), `skeleton`, `mummy` (dried keeper), `constrictor`/`wyvern` (stand-in for the Hourglass). Tilesets: `desert/`, `w1/` dune and beach (surface), Pixel Crawler 16-px walls and `temple/` sewers (Strata), new library interior (prompt in bible Art). Dune class (OVERWORLD §5).

## Monsters and NPCs
Target M as before (1 tier-3, 2 tier-4, 3.5 tier-5). Proposed, unrun.

| Who | Id | Sprite (have / need) | Target M |
|---|---|---|---|
| Watch spear | `muulauSpear` (`sarnak` base, tier 3) | have `sarnak-figure` | 1 |
| Warden Sambuuz | NPC / duel | have `sarnak`, tinted | 1.5 |
| Burynai digger | NPC (trade) | have `burynai` | n/a |
| Skorpikis | `skorpikis` (data, new) | have `skorpikis` | 1 |
| Looter | `looter` (`bandit` base) | have `thief` | 0.6 |
| The Hourglass | `duneWyrm` (data, new; tier 4) | need: dune wyrm, glass belly with scrolls inside. Stand-in `wyvern` art (coatl) tinted sand | 2 |
| Colony dead | `colonyDead` (`skeleton` base, harness) | have `sarnak-skeleton` | 0.6 |
| Foreman Oruuth | mini-boss | have `sarnak-skeleton` scaled | 1.5 |
| Dried keeper | `driedKeeper` (`mummy` base) | need: desert-dried lizardfolk mummy in scribe's robes. Stand-in `lizardfolk-skeleton` tint | 0.8 |
| Spectre (plague wailer) | `spectre` re-tiered | have `spectre` | 2 (set after tiers.js) |
| Scholar's ghost | `scholarGhost` (non-hostile by default; tied to a book) | have `sarnak-ghost` | n/a |
| Shelf-wight | `shelfWight` (`skeleton`/`mummy`, wakes at noise) | have `lizardfolk-skeleton` | 0.8 |
| Ewulonga | NPC / guard | need: ghost of an old lizardfolk archivist in faded green robes with a ledger. Stand-in `sarnak-ghost` tint green | 2 |
| Ghaaza | NPC (ghost) | have `sarnak-ghost` | n/a |
| Xalgoz | boss (ward magic, drinking scale) | have `xalgoz` | 3.5 |

Sprite needs: 3 (dune wyrm, dried keeper mummy, Ewulonga) with stand-ins. Props: winch frame, bell tower top, Lectern with red scale, the Concordance (open book), book-carts, Kingless Ward line, fever-sealed ossuary doors.

## Art (never create_character)
Tilesets above; new: library interior set, buried-town ground. `ART.md`: library roofs in sand (C, 10). Props per above [column/arch/altar/book/locked door]. No animation.

## Quests and flags
Proposed flags: `ng_colony_laid` (rite carried, dead lie down), `ng_ghosts_freed` (count), `ng_examination_passed`, `ng_hush_broken` (a fight woke the aisles), `ng_books_burned`, `ng_name_given` (taken, given to Venril, burned, kept), `knows_ledger`, `knows_letters_8896`, `knows_slaying_order` (feed Shegambea and Ritromgago), `ng_register_found`. Quests, one line: "Bring them home" (Sambuuz: the colony's bones to Muulau); "The last page" (free a ghost); "Examination" (Xalgoz). Revisits (bible) as dressing: a Ring beast comes to burn the Slaying Account once the name leaves (Tier IV, deferred); Muulau opens the Far House as a school with ward-magic trainers (deferred); the Hourglass replaced within a year if killed.

## Sims: tiers.js --enc, crawl.js, pace.js
```
node tools/tiers.js muulauSpear duneWyrm colonyDead driedKeeper spectre shelfWight xalgoz --n 24
node tools/tiers.js --enc ng_dunes/<hourglass> --enc ng_strata/<plague layer> --enc ng_house/<aisle>
node sim/crawl.js ng_dunes ng_strata ng_house --n 30 --party 3 --metrics
node tools/pace.js ng_dunes ; node tools/pace.js ng_strata ; node tools/pace.js ng_house
```
Target: a party of 3 at L6 crosses 1 with one rest and sneaks 2; 3 punishes a fighting party (more wights per fight); Xalgoz at L7 with 4 not swept. Results to `sim/FINDINGS.md`.

## Checklist
- [x] maps (overlay, 2 doors) - [x] data - [x] art (stand-ins) - [x] tiers - [ ] crawl - [x] pace - [x] tests, validate - [ ] screenshots - [ ] user played

## Built (2026-12-07)
| Area | Place | What |
|---|---|---|
| 1 | layout site `ngoumigami` (bz_7_1): bible grid at 1.5x, 60 × 26, dunes, sand, glass, beach, sea | Watch post (2 spears, docile, parley Sambuuz, peace `ng_watch_pass`); buried town (`@` wall tops, paving): bell tower and the Burynai, Colony Shaft `ᛅ`, colony tools, buried market; Skorpikis nest (NW house); Glass Field and the Hourglass (peace `ng_hourglass_led`, loot `ward_book`); the Sink `ᛊ` (a drop); looters' camp and Jorab; tide steps; Sea Cave `ᛍ`; inland track north, coast track east |
| 2 | `ng_strata` 60 × 38: six legs, K12-11 down to K2 | ramp head; colony dead under Oruuth (docile, peace `ng_colony_laid`); dig journal (`ng_fever_known`); Drought cistern (`ng_cistern_found`); central shaft (a drop to the foot); Plague Layer (2 plague wailers), fever dust (`ng_fever_dust`, no fever); Sink landing; chapter house (Ghaaza); a scholar's ghost; keeper streets (dried keepers, asleep), house shrine, two strongboxes; Siege Layer (besiegers, docile), breach; flooded foot, Sea Cave; stair down |
| 3 | `ng_house` 78 × 28 (grid 2x; Reading Hall doors added) | Reading Hall (the Hush, tables); West Stacks (Letters of 8896: `knows_letters_8896`; wights asleep); East Stacks (wights, ward primer, theory of the dead); Copying Room (copyist, Slaying Account: `knows_slaying_order`, `rm_order_known`); Census Shelves (Ledger of Sathir: `knows_ledger`; the Register); Kingless Ward (note); Ewulonga's cell (false shelf, secret TN 12); Sealed Stack (Xalgoz, Lectern, Concordance) |

The Examination: `xalgoz_npc` topics `ended`, `east`, `sold` (each needs its document flag), `pass` (all three: `ng_examination_passed`), `name` (`first_slain_name`: opens Ritromgago's door; `ng_name_given`). Colony: Sambuuz `promise` (`ng_watch_pass`, `ng_rite_known`) -> Ghaaza `rite` (`ng_colony_laid`) -> Sambuuz `home`. Ewulonga turned by `knows_ledger` (`ewulonga_turned`). Burynai: `ng_burynai_ways`, `ng_hourglass_led` (10 gold).

New: monsters `muulauSpear`, `looter`, `skorpikis`, `duneWyrm`, `colonyDead`, `driedKeeper`, `shelfWight`, `plagueWailer` (Ruling 2: a Tier III spectre; data `spectre` kept, tests use it); factions `muulau_watch`, `far_house`; goods `colony_journal`, `last_register`, `ward_primer`, `ward_book`; 8 NPCs.

Departures: area 1 at 1.5x, not 72 × 48; Strata 60 × 38, not 60 × 60; Far House grid at 2x. Not built: sandstorm and bell, the Sink collapsing on a fight, the Hush raising aisles (one wandering group stands in), fever, book-carrying waking the colony, ghosts' gifts beyond one, friend-of-the-Far-House pass, Kingless Ward gate, burning books, Xalgoz as a fight, the name's fates beyond giving.

## Rulings (the user, 2026-12-05: all defaults)
1. Gap +4 at a start (OVERWORLD §6): the tell is the Watch post, the bell and the bones. Recommend accept; a party at L2 gets in only by Sambuuz, the Burynai or the Sea Cave.
2. **Retune approved (the user, 2026-11-30); at build.** Spectres (D5) go to the Plague Layer, not the surface; data `spectre` is level 15, tier-5-like (scythe, wail) and out of place at III. Recommend re-tier by `tiers.js` and cap at two per encounter; scholars use a new non-hostile `scholarGhost`.
3. Kingless Ward: item flag (`regalia`), not party membership. Recommend yes; no crowned-blood check.
4. Footprints (72 × 48, 60 × 60, 80 × 56) v slot: Dune Town an overlay scaled to bz_7_1; Strata and Far House door maps at bible size. Recommend that.
5. Burning the library: fights burn books; a flag `ng_books_burned` strips loot and the name. Recommend a flag and dialogue, no per-book simulation.
6. Examination as scripted topics, answers from found documents (flags). Recommend yes; no free-text.
7. The Register: found by search (Census Shelves, Ewulonga's cell) not by a quest marker. Recommend a flag at pickup; its use (burn, return) belongs to Shegambea and the main arc; here only found or not.
8. The Hourglass: new `duneWyrm` monster or a re-skin. Recommend new (tier 4), avoidable by the Burynai's goat and drum, killable; sprite wanted, stand-in `wyvern`.
