# Voices

How people talk (the user, 2026-12-26: tighter writing, major figures rare, speakers told apart, history hinted at).
Data: `voice`, `says` in `npcs.yaml`; `voices.yaml`; `assets/world/cities.yaml`. Counts: `tools/voices.js`.

## 0. Rules (the user, 2026-12-26)
| | |
|---|---|
| Opening line | A short, ordinary hello: "Good morning.", "Hello. I'm Ysa.", "Halt." Twelve words at most (`voices.test.js`). What they want or know waits to be asked. `{time}`, `{Time}`: morning, afternoon, evening |
| First reading | A stranger to the place understands every line at once. No local thing (a cord, a tag, "the Bowl", "the Unslept") unless the line itself says what it is |
| The player's questions | What a person would say: "Any news?" |

## 1. Source
| | |
|---|---|
| Transcripts | CRD3 (Rameshkumar and Bailey 2020, github.com/RevanthRameshkumar/CRD3, CC BY-SA 4.0): 159 episodes, Campaign 1 to E115, Campaign 2 to E46. Not kept here |
| Why not kryogenix | The cloud network refuses www.kryogenix.org. Same shows; its coverage not compared |
| Player characters | Turns within two of an NPC's quoted line, no rules talk. Separate cleanly |
| Matt's NPCs | Quoted speech where the name comes thick. Noisy: hints only |
| Use | Habits and rates. No line copied |

## 2. One actor, several characters
| Actor | What changes between characters |
|---|---|
| Taliesin | Percy: 8.0 words a sentence, "possibly, reasonable, fair", 10% open on a clause before the subject. Molly 7.2: opens on "you". Caduceus 7.2: 29% open on "I", hedges most (1.6 per 100 words), "nice, pleasure" |
| Liam | Vax: 7.4, contracts 78%. Caleb: 7.9, contracts 57%, understates |
| Sam | Scanlan 6.9. Taryon 7.6. Nott 5.8, 15% exclaimed |
| Travis | Grog: 6.3, contracts 82%, says when he doesn't know a word. Fjord: 7.3, hedges 1.0, "might, indeed" |
| Laura | Vex: 6.1, "darling, dear". Jester: 6.4, 13% exclaimed, "because, really, stuff" |
| Marisha | Keyleth 6.6. Beau 6.2, contracts 91% |
| Ashley | Pike 6.6, soft words. Yasha 5.9, hedges 1.3, stops early |
| Matt | Court (Uriel, Allura): 11-13, a fifth of sentences long. Gilmore: 6.0, half fragments. Raishan 10.2. J'mon 10.3, contracts 32%. Trent 7.7, contracts 46%, 20% questions |

Taken from it:
| Finding | Rule here |
|---|---|
| Length alone separates little (5.8-8.0 among players); length, contraction, opening and hedging together do | Set at least three of these per people |
| Vocabulary marks a person less than sentence shape | Shape first, then a few words |
| Rank reads as long sentences and few contractions; power held back reads as short ones and questions | Officials long, Venril short |
| Humor differs in kind | §5 |

## 3. Guarded answers
Asked straight, Beau returns a question 34% of the time, Vax and Jester 31%, Percy 16%. Molly pleads unsure 17%, Fjord 10%.

| Dodge | Model | Here |
|---|---|---|
| Asks back | Beau, Vax | Ysa, Venril, Brask |
| Answers narrower than asked | Percy | Hegemony, Muulau |
| Understates | Caleb | Lantern Order, Marta on the raid |
| Agrees, gives nothing | Caleb | Hospice |
| Praise, then another subject | Caduceus, Gilmore | The dead, Sozhozengo |
| Institution speaks, no "I" | Trent, court NPCs | Assay |
| Compliment that is a threat | Trent | Emagrip, Iirajou |
| Joke round the truth | Molly | goblins, Karvar |
| Swagger | Beau, Grog | orcs, Edembe |
| One true thing, then stops | Yasha | Elves, sarnak, Old Fire |

## 4. Peoples
Words a sentence, share of sentences of 18 words or more, contractions: `tools/voices.js`, 2026-12-26.

| Voice | Words | Long | n't | Marks |
|---|---|---|---|---|
| `karvar` | 8.1 | 10% | 3% | Plain, work words, jokes on themselves |
| `lantern` | 9.5 | 15% | 5% | Tired, soft, hedges most (2.5 per 100 words) |
| `hospice` | 13.3 | 30% | 2% | "I", "dear", "I'm afraid"; "finishing" for dying |
| `barjiy` | 7.6 | 8% | 3% | Sums, water, receipts, conditions |
| `assay` | 12.0 | 31% | 2% | Passive, no "I" for bad news |
| `hegemony` | 7.4 | 9% | 2% | Object first, impersonal, dry; officials long, townsfolk clipped |
| `gnome` | 8.3 | 12% | 5% | Exact numbers, piled clauses |
| `orc` | 6.9 | 3% | 4% | Short, silver and years; the Valley-Born exclaim |
| `gnoll` | 7.3 | 9% | 4% | Present tense for the past, body and food; daughters command, males whisper |
| `ntaba` | 8.0 | 4% | 6% | Topic first, "we", counts by clutches |
| `froglok` | 8.7 | 14% | 3% | Run-ons, repeats, name first, water |
| `drowned` | 10.5 | 18% | 6% | Courtly periods, "one", hunger breaking them off |
| `dead` | 10.4 | 16% | 3% | Host's manners, wandering, never "dead"; old soldiers short |
| `goblin` | 6.9 | 7% | 7% | Patter, exclaims |
| `rime` | 6.7 | 7% | 11% | Childlike, 72% exclaimed |
| `kobold` | 6.0 | 5% | 5% | Whisper, unfinished; "the big ones" |
| `giant` | 7.0 | 0 | 2% | Slow, one clause a sentence, craft |
| `dragon` | 6.1 | 0 | 0% | Possession, accounts |
| `dragonborn` | 7.9 | 4% | 4% | Bones, family, careful clerks |
| `sarnak` | 6.7 | 2% | 4% | Report form, subject dropped |
| `minotaur` | 7.6 | 10% | 0 | Old formal, inverted; the newly made lose words |
| `elf` | 5.3 | 0 | 3% | "No." Few words; Thewe, long away, "darling" and a price |
| `emagrip` | 7.2 | 2% | 0 | Politeness as threat, bells, papers; Ishamar a tired soldier |
| `edhavab` | 7.5 | 5% | 3% | Spoken law, witnesses, distrust of paper |
| `iitanii` | 7.3 | 1% | 1% | Proud, blunt, dry about walls and duels |
| `sozhozengo` | 7.6 | 8% | 1% | Lush, prices, masks |
| `muulau` | 6.5 | 0 | 0% | Gates, records, precedent |
| `saltpans` | 7.4 | 6% | 6% | Working plain, pay and suppers; tributaries careful |
| `free` | 7.4 | 14% | 0 | Dry soldier |
| `xalgoz` | 11.5 | 21% | 9% | Examiner; "One. Two." |
| `white`, `umuze` | | | | Paranoid questions; endearments that don't answer |
| `venril` | | | | §6 |

In a people, one person breaks the pattern (Luwofesho's patter and Ngoro's fright among officials; Edembe's swagger
among the Drowned; Umezi terse among frogloks; Iirajou's "I adore visitors" among gnolls). An outsider in a town talks as
their own people do (`talk` in `cities.yaml`).

### What they know, and don't
| Kind | Examples in the data |
|---|---|
| Knows the fact, not the meaning | Azhela's husband on the raking song; Mira's guards and the Thread; Jorab and the red scale |
| Wrong, and sure | Hohima: the Snow-Mother empties the farms for them. Dagmar: kill the mother and the rest clear off. Xalgoz on the Hegemony's schoolbooks: taxes |
| Wrong, and half knows | Sirrip: "it was the fire, or it was one well" |
| Won't look at it | The mother in the bricked shrine; Quiwo and supper; the elder on the seventh door |
| Told not to ask | Factor Bulale on who pays; Ghurr on who hired them |
| Has it on paper only | Assay ("repairs"), the Hegemony ("entered as weather") |
| Knows, and says so sideways | Pell, Corvin, Kasra on the wardens |
| Two accounts, no ruling | Ibexu and Sirrip; the lizardfolk and Thaarnou on the lake |

## 5. Humor
| Kind | Who |
|---|---|
| On themselves | Karvar, dragonborn |
| Dry, in the sum | Barjiy, gnomes, Iitanii, Edhavab |
| Doesn't know it is funny | Goblins, rime goblins, the Assay |
| At you | Gnolls, dragon, orcs |
| None | Elves, Venril |

## 6. Major figures
| Rule | |
|---|---|
| Seen in one place, and always there | Venril: beside the throne in the Green Hall, any hour, the Archive read or not (the user, 2026-12-26: no day or night inside a dungeon) |
| Named by few | Others say "he", "the governor", or stop. Jabiku uses the name |
| Place hinted, name held back | Zhaneyumba, Isandu, Asmshara, the throne, the hall's blurb, the quest's last stage |
| Asks more than he answers | Short, no figures of speech, no threats, answers the question behind the one asked |
| Motive never stated | Only what he did, and people who disagree about it |

## 7. Lore
| Do | Don't |
|---|---|
| Name a war, a king, a road, and move on | Say who fought, when, or what it means |
| Let two people give different accounts | Settle it, in dialogue, journal or item text |
| Let the thing be worn, reused, misread | Label it |
| Keep years to clerks and scholars | Dates in `look` or `event` text (`NOTES.md`) |
| Directions, prices, dangers, quest stages: plain | Make the player guess where to go |

## 8. Check
`node tools/voices.js` ends on this: each speaker taken out, matched to a people by sentence shape alone (no words).

| | Right people first | In first three | Words a sentence, between speakers |
|---|---|---|---|
| Before 2026-12-26 | 9% | 27% | 10.2 ± 1.5 |
| Words rewritten | 10% | 32% | 8.0 ± 1.7 |
| Shape rewritten | 23% | 36% | 10.4 ± 4.6 |
| Openings cut to a hello, news and stock replies made plain (chance 6%, 17%) | 21% | 33% | 9.1 ± 3.0 |
| Chance | 5% | 16% | |

New speaker: pick a `voice`, write, run `node tools/voices.js --who <id>`; the nearest neighbours should be its people.
Shape only: whether a line reads well is for a person to say.
