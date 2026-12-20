# Notes: who wrote it, who sees it

The user, 2026-12-20, on the Orc Valley's "The slave pens" note: "What is this text, and from whose perspective is it
supposed to be written? In the game, who wrote it and why?" Audit of all 180 `kind: note` entries (58 open world, from
`assets/world/w1-layout.yaml`; 122 in `data/places.yaml`). Plan only; no stopgaps (memory `feedback-no-stopgaps`).

## How notes work now
| Fact | Where |
|---|---|
| One kind, `note {text, sets, starts}`, for writing, scene text and actions | `docs/guide/DATA.md` |
| Fires once, on stepping onto its square; sets its flags | `src/game/explore.js` `enterSquare` |
| Always titled "You read" | `src/ui/game/screens/explore.js` (`case 'note'`) |
| A scroll drawn on its square unless `sprite: none` | `src/ui/game/tilemap.js` |

So a description of a place reads as a document with no author, and an action note ("Break the dam") happens when the
party walks over it.

## Findings
| Code | Fault | Notes |
|---|---|---|
| K | Tells a fact the party can't get by looking: history, dates, customs, names of the unseen, what others do at other hours, hearsay with no speaker present | 83 |
| N | Narrator voice: explains meaning, draws the party's deduction for it, says what others would think | 23 |
| A | An action done for the party by stepping on a square (no choice) | 3 |
| E | Something that happens to the party (a fall, a dream, a breath of dust): an event, not a reading | 7 |
| D | A developer note in player text ("(not built)") | 3 |
| ok | Sound as it is in its new kind | 71 |

Some notes carry two codes. Real writing (a sign, an inscription, a ledger, a letter, a mural) is mostly sound: the
faults cluster in scene text.

## The fix
### Kinds (replace `note`)
| Kind | What | Title | Drawn | Fires | Rule |
|---|---|---|---|---|---|
| `read` | A made thing someone wrote, cut or painted: sign, inscription, ledger, letter, slate, mural, mosaic | "You read" | Its `sprite` (board, stone, book), never a loose scroll unless it is one | On facing it and acting (F), as other objects; again whenever wanted | Has `by` (who made it) and `for` (why) in data, never shown. Text is what it says, plus one line of what it is. No diaries (memory `feedback-no-diaries`) |
| `look` | What the party sees, hears, smells here | The label | Nothing of its own | On first stepping onto its square (as before) | Present tense; only what is in front of them now. No history, dates, customs, unseen names, hearsay without a speaker, deductions, others' opinions |
| `event` | Something that happens to the party here | The label | Nothing | On stepping on it; `when` a condition (`{part: dusk}`) | Second person, what happens and what they feel; no explanation |
| `act` | Something the party may do | The label | The thing's sprite; solid | Faced: `see`, then the `act` button; `text` on doing it, `after` once done | Its own legend kind (`act`), `requires` a condition |

### Where unearned facts go
Each K fact moves to one source the party can reach, or is cut:
1. A person nearby, as a parley topic (`npcs.yaml`): a captive, a guard, a priest, an orderly already named in the text.
2. A `read` object nearby with a reason to exist: a duty roster, a posted order, a marker stone with a date cut in it.
3. Cut, when the fact is only colour.

A clue a quest needs (`sets` read by a quest) must keep at least one source; `tools/flags.js` checks set-never-read and
read-never-set flags after the move.

### Engine and data steps
| # | Step | State |
|---|---|---|
| N1 | `read`, `look`, `event` kinds in `explore.js` (fire rules above); `act` on props via the facing prompt; titles in the UI; no scroll for `look`/`event` | done 2026-12-20 |
| N2 | `validate.js`: `note` is an error; `read` needs `by`, `for`, `sprite` (or `sprite: none` for writing on a wall drawn by the map); text with `(` … `)` dev notes is an error; `look` or `event` text with a date (four digits), "says" or "would" is an error | done 2026-12-20 |
| N3 | Re-kind and rewrite the 180 by the table below, in `w1-layout.yaml` (then worldgen) and `places.yaml`. Player text to the writing style (memory `writing_style.md`) | done 2026-12-20 |
| N4 | New parley topics and `read` objects for moved facts; `tools/flags.js` clean | done 2026-12-20 |
| N5 | D rows: the unbuilt mechanics go to ISSUES §4 (not built); the text loses the note | done 2026-12-20 |
| N6 | Tests: a `look` shows its label; a `read` fires on F only; an action needs the choice; `tests/` for the dam and the lever | done 2026-12-20 |
| N7 | DATA.md: the three kinds and `act`; this doc's rules | done 2026-12-20 |

All free; one commit per step, N3 by area (open world, then each dungeon group).

## Table (faulted notes)
Place, legend key, label. Kind: the new kind. Fix: what changes; "→ NPC" means a parley topic with someone the place
already has, picked in N4.

### Open world (`w1-layout.yaml`)
| # | Place [key] label | Codes | Kind | Fix |
|---|---|---|---|---|
| 2 | bz_2_7 [ᚶ] The Mourners' hymn | K N | event (dusk) | Fire at dusk only, the singing heard; who the First Slain is → NPC (Mourners); the Guard's look stays, "pretend" out |
| 3 | bz_2_7 [ᚠ] The Spear House | ok | look + read | Split: the shrine (look) and the bronze plate (read, by the shrine's priests) |
| 4 | bz_2_7 [ᚽ] The jungle edge | K | look | "The record counts a great-beast lair…" → a posted Guard notice (read) or NPC |
| 5 | bz_2_7 [ᚰ] Relic stalls | N | look | "It is salt from the pans" → a stallholder (NPC); keep the wink |
| 6 | bz_2_7 [ᚾ] Rakers on the pans | N | look | "Nobody can tell you whose names" → a raker NPC topic |
| 7 | bz_2_8 [ᛀ] The Burned Quarter | K | look | Who lived there and why it burned → NPC (Garrison); keep the chalk marks |
| 8 | bz_2_8 [ᚹ] The river landing | K | look | "Old enough to be Mujumbua's" cut, or a date cut on the ring (read) |
| 9 | bz_2_8 [ᛛ] The 9725 breach | K | look | Label "The breach"; who broke it, when → the Wall of Names' log (13) or NPC |
| 11 | bz_2_8 [ᛜ] Hunters' bones | K | look + read | The bounty chit as a read; "came inside at night" cut |
| 15 | bz_2_8 [ᚸ] The Clearance Road | K N | look | What the litters are for → NPC (a Quiet Village); keep what passes |
| 17 | bz_4_2 [ǚ] The palace treasury | K | look + read | "Burnt and rebuilt eleven times" cut; ledger page as read |
| 19 | bz_4_4 [c] Green glass | K | look | Dragon's fire → NPC (Lodge); white stones stay, "the Lodge has marked" → a Lodge marker (read) |
| 21 | bz_4_9 [Բ] The Tithe Stair | K | look | Steps worn into cups stays; the tithe history → NPC or the Compact stone |
| 22 | bz_4_9 [Ը] The shore landing | K | look | Boats drawn up, mourners' tokens (seen); the custom → NPC |
| 23 | bz_4_10 [Է] The twelfth foundation | K | look + read | "Left in 9915" cut or a foundation stone (read); the slate as read |
| 24 | bz_5_2 [Г] The pyre-ground | K | look | Ash, small bones stay; the wardens' rule → NPC (warden) |
| 25 | bz_5_2 [ḃ] The plague pits | K | look + read | The 9350 date cut on the capstone (read, by the wardens) |
| 26 | bz_5_2 [ḋ] The Pickers' great dig | K | look + read | "Toward the First Crown" → the sign or NPC; KETTA'S sign as read |
| 28 | bz_5_8 [з] Short Freedom cairns | K N | read | Dates cut on the stones (read, by the freed kobolds); "someone leaves messages" cut |
| 31 | bz_5_10 [ζ] The Ice-Split | N | look | Show the split blocks and frost-cracks; the deduction is the player's |
| 32 | bz_5_10 [δ] The Bell-House | K | look | The noon legend → NPC (settlers) |
| 33 | bz_5_10 [η] Iyenja's last stand | K | look | "The sea master fell here" → NPC; keep the hand-mark |
| 36 | bz_6_5 [о] The water-door | K | look | The rite and "should steam" → NPC (priest) |
| 37 | bz_6_5 [д] The Long Stone | K | look | The shadow rule → NPC (council) |
| 38 | bz_6_9 [D] An earth dam | K | look | "Should flow east to the nesting grounds" → the frogloks (NPC); the dam's look stays |
| 39 | bz_6_9 [X] Break the dam | A | action | On the dam prop: "Pull the timbers loose" with a choice; sets `banks_restored` |
| 40 | bz_7_1 [ᛂ] The inland track | K N | look + read | Distance on a waystone (read); "left as a sign" cut |
| 41 | bz_7_1 [ᛏ] A street of the twelfth Keeping | K | look | Label "A buried street"; "twelve Keepings' worth" cut |
| 44 | bz_7_1 [ᛉ] The Glass Field | K | look | "Something thirty steps long sleeps under" → only if it shows (a shape under the glass) |
| 45 | bz_7_1 [ᛇ] The tide steps | K | look | The cave at low tide → shown when the tide is low, or NPC |
| 49 | bz_7_9 [V] The quarry | K | look | "From Ixiumu's shore villages" → Umezi (NPC, there) |
| 50 | bz_7_9 [Y] The slave pens | K | look | Stakes, chained gate, empty pens; the routine and the key → Umezi (NPC) or a duty board in the Camp (read) |
| 51 | bz_7_9 [n] The burn-ground | N | look | "Every gnoll would call it…" → gnoll NPC topic |
| 52 | bz_7_10 [l] A gnoll lookout cairn | K | look | "Old Tally has it all on cords" → gnoll NPC |
| 53 | bz_7_10 [y] The sky-thing | N | look | Who would buy it → NPC (Ring, Lodge) |
| 54 | bz_7_10 [m] The rendering-pit musk | A | action | "Roll in the muck" with a choice; sets `musk` |
| 55 | bz_8_7 [ᚫ] The Shield-River | K | look | "Every farm… drinks it" cut |
| 56 | bz_8_7 [ᚣ] The snow-bridge | K | look | "Holds two at a time" → the reeve's posted warning (read) |
| 57 | bz_8_7 [ᚤ] The frozen travellers | K | look | "Last year" cut |
| 58 | bz_8_7 [ᚨ] The frost line of 9990 | K | look + read | Label without the year; the reeve's red band with a painted date (read) |

### Dungeons and towns (`places.yaml`)
| # | Place [key] label | Codes | Kind | Fix |
|---|---|---|---|---|
| 61 | chejeumu_cellars [n] A froglok tomb-niche | K | read | "Never got onto the Wall of Names" cut |
| 63 | orc_castle [Z] A sealed stair | N | look | "No orc will say" → orc NPC topic |
| 64 | orc_castle [d] Dice and letters | N | read | "May not exist any more" cut |
| 65 | orc_castle [J] The jar-rooms | N | look | Why nobody guards them → orc NPC |
| 66 | orc_castle [K] The pit | K | look | The challenge rule → orc NPC (a rule the party needs: must have a source) |
| 67 | orc_castle [l] The factor's letters | K | read | Daap's cipher named only if the party has seen it (flag) |
| 69 | hr_den [l] A ribbon and a list | N | read | "The Patient buys the road's dead…" cut: the list says it |
| 70 | hr_den [n] Pups | N | look | "Every gnoll would know" cut |
| 72 | temple_sewer [Q] Inside the outfall | N | event | "An empty seat with a name" cut |
| 74 | temple_sewer [P] The source grating | K | look | "The bars are the builders'" cut |
| 75 | temple_ritual [D] (no label) | E | event | Label it; arrival event |
| 78 | temple_deep [v] Tally marks | K | read | "Older than the village… clutch-count" cut |
| 79 | ember_lake [q] Thewe's vent-shaft | K E | look | Where it runs → Thewe (NPC); taking it is an action (sets `exeomo_vent_taken`) |
| 82 | ember_gnomes [C] The fort's stores | K | look | "Eleven years" cut |
| 83 | ember_castle [w] The portcullis lever | A | action | "Throw your weight on it" with a choice; sets `ember_winch` |
| 90 | ember_kobolds [q] The king's den | N | look | "Never left them" cut |
| 91 | ember_kobolds [F] The sparring ground | N | look | "To prove they can" cut |
| 95 | ember_citadel [i] A guest room, very cold | K | look | Whose room → the egg letter (97) or NPC |
| 99 | ember_gallery_x [c] The ledger | K | read | "The same mark the Factor stamps" only with a flag that the party has seen the ingots |
| 100 | ih_mines [h] A sighting-glass | K | look | "The fourth sack's engineers" cut |
| 101 | ih_mines [x] A sap under the hill | K | look | "Its eleven layers" cut; digging heard stays |
| 102 | ih_culvert [v] Scratches | N | read | "They got out" cut: the boat says it |
| 103 | ig_quiet [s] The Stone Wall | K | look | "Every forebear of every family" → NPC (orderly) |
| 104 | ig_quiet [H] The harbour | K | look | The ship without lights → the orderly (NPC) |
| 106 | ig_cistern [o] The ossuary | K | look + read | "The Patient judged unfit" cut; the ledger as read |
| 108 | ig_cistern [B] The Quiet Barge's landing | D | look | "(Opens on a revisit.)" out; the mechanic to ISSUES §4 |
| 110 | omo_market [n] The foot of the ruin stair | K | look | The Lamp-Men → NPC |
| 111 | omo_market [N] Under the sea-arch | E | event | Arrival event (sound) |
| 113 | ibrati_ribhall [o] The oath-stone | K | read | "Where thieves have taken some" cut |
| 114 | nb_catacombs [F] The far door | K D | look | Dawn rule → priests (NPC); "(not built)" out, to ISSUES §4 |
| 115 | lab_halls [f] The Hall of First Things | K | look | Why the tokens → NPC (minotaur) |
| 116 | lab_halls [s] The Compact stone | K | read | "The Asking happens before it" → NPC |
| 118 | lab_halls [o] The calf-ways | K | look | "The young use… toward the Centre" cut |
| 120 | rm_drain [x] Wet salt | N | look | "Or the niches hear you" cut: the echo shows it |
| 121 | rm_dig [m] The Pillar Halls | K | look + read | "Six thousand years ago" cut; the slate as read |
| 122 | rm_dig [c] The shift-board | K | read | Pilgrims named so on the board |
| 123 | rm_dig [z] Nzhola's Last Camp | K | look | His name from something on him (a tag: read) |
| 125-127 | rm_tomb [s, h, t] The neck, chest, tail | K | look | Where the skull and heart went, which spear struck first → NPC or the Slaying Account (141) |
| 129 | rm_tomb [L] The Dreaming Ledge | E | event | Arrival or rest event |
| 132 | ng_strata [w] The Drought Layer cistern | K | look | "Keeping 11's last" cut |
| 133 | ng_strata [f] Fever dust | E | event | Event; the sickness it gives stays |
| 135 | ng_strata [h] A house shrine | K | look + read | The scroll-case as read (the oath) |
| 138 | ng_house [H] The Hush | N | look | "Something… listening" cut unless it shows |
| 139 | ng_house [L] The Letters of 8896 | K | read | "The Hegemony's histories call it" cut |
| 143 | ng_house [K] The Kingless Ward | K D | read | Rule cut in the floor (read); "(not built)" out, to ISSUES §4 |
| 147 | sg_hall [j] An envoy's empty chair | K | look | Whose chair → Venril or a courtier (NPC) |
| 148 | sg_hall [a] The Archive of the Dead | K | read | "Told to him by the dead" → the archive's own preface |
| 149 | sg_gardens [Q] Up from the drains | K E | event | "Where Venril keeps court" cut |
| 151 | sg_gardens [d] The drains | K | look | What they carry → the tally-board (150) |
| 153 | ice_warrens [r] The sled-run | K | look | Racing for rank → goblin NPC |
| 155 | ice_warrens [j] Spoons | K | look | Where they come from → goblin NPC |
| 156 | ice_hold [m] The mead-table | K | look | The guest-rite → the hall's NPC (a rule: must have a source) |
| 158 | ice_court [f] The Kept | K N | look | Who they are → each one, thawed (NPC) |
| 159 | ice_court [v] The Cold Vault | K | look | What the Ring said → the White's library (160) |
| 161 | ice_court [B] The Breath-Well | K | look | The dusk breathing → an event at dusk |
| 163 | ice_court [c] The cornice | N | look | "Would bring the slope down" → cracks seen, the judgement the player's |
| 164 | ingouma_silt [w] The Wall of Names | K | read | "More than Ixiumu's Roll remembers" cut |
| 165 | ingouma_silt [I] A knight's name | K | look | Label to match the text (a collared dead) |
| 166 | ingouma_silt [y] Iyenja's Rest | K | look | The price → the dead (NPC) |
| 168 | ingouma_throne [z] The Last Door, from inside | K E | event | "Every one the lake took" cut |
| 169 | ingouma_throne [s] The Seats of the Kings | K | look | "Umoqa's" → names cut on the seats (read) |
| 172 | ingouma_throne [l] The larder | K | look | "Iyenxa's" scouts named by them (NPC) |
| 173 | lab_centre [r] The Compact ring | K | look | What she can't pass → she says it (NPC) |
| 174 | lab_centre [p] The Making-pool | K | look | What it does → NPC or the Compact stone |
| 175 | lab_centre [t] The tithe pens | K | look | "Breaks the Compact" → NPC (a rule: must have a source) |
| 177 | lab_road_n [w] The flooded stretch | N | look | "Air for the patient" cut |
| 178 | lab_road_n [h] The ghoul-tunnel's mouth | K | look | "Quxamba's diggers" cut |
| 180 | lab_road_s [b] The bone-shrine | K | look | "The Herd that drowned in 1665" → a marker (read) |

Rows not listed (70): sound; they take `read` (signs, inscriptions, ledgers, letters, murals: 12, 13, 16, 18, 34, 43,
47, 48, 59, 60, 62, 71, 76, 77, 84, 88, 89, 94, 96, 97, 105, 109, 112, 124, 130, 131, 140-142, 145, 154, 157, 160, 167, 171,
176, 179) or `look`/`event` (1, 10, 14, 20, 27, 29, 30, 35, 42, 46, 68, 73, 80, 81, 85-87, 92, 93, 98, 107, 117, 119,
128, 134, 136, 137, 144, 146, 150, 152, 162, 170), with `by`/`for` added to each `read`. Numbers are the audit's order
(`data/outdoors.yaml` then `data/places.yaml`, legend order).

## Built (2026-12-20)
- `src/game/explore.js` (`WORDS`, `standing`, `words`; `read` and `act` in `cell`, `describe`, `act`), UI title from the
  event, scroll only for `sprite: scroll`, standing reads and acts drawn as props (`mapview.js`).
- `src/data/content.js`: `note` an error; `read` needs `by`, `for`, `sprite`; `act` needs `act`, `sprite`; dev notes in
  text an error. `tests/words.test.js`.
- All 180 rewritten in `places.yaml`, `outdoors.yaml` and `w1-layout.yaml` (its own `on` letters kept).
- Differences from the table: each "look + read" split became one entry (a `read` whose first line says what the thing
  is, or a `look` with the writing cut); no new map squares. Moved facts already had a source (Umezi: the pens' key;
  Old Tally, the guest-rite, the ship without lights, the Lamp-Men, Umuze: the ring and the Making), so N4 added no
  topics. A road's end is now `end: true` (ember_citadel `N`), not "a note drawn as nothing".
- Solid now (prop drawn): bz_4_2 bounty board (on the road: walk round), bz_5_8 cairns, bz_5_10 Kings' Stair,
  bz_7_9 Charter Board, bz_6_9 dam timbers, bz_7_10 rendering-pit, ember_castle lever. Not looked at in a browser.
- `assets/wip/ember/places.py` (the Ember seed, superseded by `data/`) still says `note`.

## Log
| Date | Step | Result |
|---|---|---|
| 2026-12-20 | Audit | 180 read; 109 faulted (K 83, N 23, A 3, E 7, D 3; some two) |
| 2026-12-20 | N1-N7 | Built; 465 tests pass; `tools/flags.js` output unchanged |
