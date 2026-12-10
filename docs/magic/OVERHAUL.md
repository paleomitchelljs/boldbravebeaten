# Magic overhaul: prepared spells and components

The user's goals (2026-12-09). Supersedes the spell words (`spells.yaml` grammar, the "Magic: words" feats) and the
spell-point pool. Words go entirely (option B, 2026-12-10): each spell states its own shape and numbers; the shape
handlers (bolt, area, ward, ...) stay as mechanics.
Defaults taken below are marked **D**; the user may overrule any.

## Goals (the user)
| # | Goal |
|---|---|
| 1 | Standard spells to know |
| 2 | Each spell needs components to prep |
| 3 | Low spells: simple components; each spell takes 10 minutes to prep |
| 4 | Feats per school lower prep time and component cost |
| 5 | Each school has three signature spells |
| 6 | Feat: prep a spell onto an item for a set number of charges (enchanting) |
| 7 | Prep spells onto the environment (runes, wards) |
| 8 | Feat: prep a spell onto an item permanently |
| 9 | Enemy casters carry component pouches and spell books |
| 10 | Common components (most zones): clay, paper, stone, salt, blood, wood, bone, hair, scales |
| 11 | Moderate (some zones): spider venom, troll blood, obsidian, rare herbs, ... |
| 12 | Gemstones: needed for many spells |
| 13 | Potent (bosses): dragon blood, dragon scales, griffon feathers, golem clay, ... |
| 14 | A finer component stands in for a lesser one of its kind and boosts the spell (dragon blood for blood) |

## Design
| Part | Rule |
|---|---|
| Spell | `spells.yaml` entry: name, school, tier I-IV, shape and its own numbers (no verb, noun or modifier), components, prep minutes |
| Standard | ~14 spells any caster may learn (Arcane 1+): bolts (fire, frost, storm, force), heal, haste, slow, ward, light, see, blink, calm, darkness, minor rune |
| Schools **D** | Six, from the tradition feats: Elemental (affinity), Necromancy, Devotion, Summoning, Mind (Mind, Fear, Shadow nouns), Warding (ritual, runes, counters). Three signatures each, learnable only with the school's feat |
| Known | Learned from a spell book (copy: 60 min, ink and paper) or a town teacher (gold); a list per character. Start: two standard spells per Arcane rank **D** |
| Prep | Out of a fight: 10 min a spell at every tier (as written) **D**; spends its components; the spell is held until cast. A fight can't prep |
| Held | Prepped spells take their tier in slots; slots = INT + `spPerRank` x Arcane (the old pool's number) **D**. Cast: the slot frees. SP, `spWeary`, `restSP` retire. Overchannel: one spell past the slots, paid as a strain wound **D** |
| Components | Goods with `component: {kind, grade, boost}`. Grades: common, moderate, gem, potent. A spell asks for kinds (`blood: 1`, `gem: ruby`); any good of that kind at or above the grade serves |
| Stand-in | A higher grade of the asked kind serves and adds its `boost`: + magnitude (bolts, heals), x duration (boons, banes, wards) **D**. Dragon blood: blood, boost 2 |
| School feats | Each school: Quick Prep (prep time halved per rank, floor 1 min) and Thrift (per rank, one common component waived; rank 2 a moderate) **D** |
| Charge item | Feat (Warding/Ritual tree **D**): prep a spell onto a worn or held item, N charges (3 at rank 1, 5 at rank 2 **D**) at N x components and prep. Anyone uses it: an item action with lead and ticks (old plan 5.1) |
| Environment | Any caster: prep a ground, area or ward spell onto a square: a rune (springs on a foe entering) or a ward zone. Lasts a day or till sprung |
| Bind item | Feat (needs Charge item): permanent. Cost x10 components and a gem of the spell's tier. Boons and wards are constant while worn; others recharge 1 charge a long rest **D** |
| Enemy casters | `monsters.yaml` `spells:` (prepped), loot `pouch` (components by the zone's grades) and `book` (a spell book: its spells copyable) |
| Sources | Common: most zone loot, shops, beasts (bone, hide as scales, hair). Moderate: region tables (`items.yaml` tables by zone). Gems: hoards, mines, Iitanii and Isdi shops. Potent: bosses' own drops |

## Steps
Each: tests and validate pass; PROVISIONAL numbers in `rules.yaml`/`config.js` with evidence in `sim/FINDINGS.md`.

| # | Step | State |
|---|---|---|
| M1 | Components: goods with `component`, the grades, the user's lists; loot tables by zone and grade; shop stock; beast and boss drops | done |
| M2 | Spell list: `spells.yaml` rewritten as named spells (standard and signatures) on the shape handlers; grammar, word feats, noun finds removed; monster `nouns`/`powers`, trinket `power`, tradition `match` moved to spell ids; tests rewritten | open |
| M3 | Known and prepped: character state, prep (time passes, components spent, stand-in boosts), slots, cast from a prep; spell book screen | open |
| M4 | Schools: feats remapped (signatures, Quick Prep, Thrift) | open |
| M5 | Enemy casters: prepped lists, pouches, books; AI casts (old plan 2.1) | open |
| M6 | Charge item; item use in a fight (old plan 5.1) | open |
| M7 | Environment: runes and wards laid out of a fight (`ritual.js` `prepare` folds in) | open |
| M8 | Bind item | open |
| M9 | Sims: caster tiers (old 2.3); component supply per zone over a crawl | open |

## Unsure (say if wrong)
- Prep time flat 10 min at every tier, or longer for higher tiers.
- Slots from the old pool's formula; whether casting without a prep is ever allowed.
- Six schools as listed; the bible names ward, death and elemental magic only.

## Log
| Date | Step | Result |
|---|---|---|
| 2026-12-09 | M1 | `items.yaml` `components` (17 kinds; grades 1 common, 2 moderate, 3 potent: gems span all three, not a fourth grade). 56 goods carry `component`: 35 old components, parts and the rough garnet graded, 21 new (the user's nine commons less salt, quartz; spider venom, troll blood, obsidian, moonpetal, blackroot, amber, jade; ruby, sapphire, diamond; dragon blood, griffon feather). Drops: spiders venom, trolls troll blood, griffons feathers, Dragon Lord blood, wolves pelts, ghosts ectoplasm. Loot: `pouch_common` in every humanoid purse; `purse_fire` (obsidian, amber), `purse_swamp` (moonpetal, jade), `purse_jungle` (blackroot, jade); gems in troll and barrow hoards. Shops selling herbs stock the commons and quartz; four markets their region's moderates. `Items.componentServes` (stand-in boost = grades over the asked one). `tests/components.test.js` |
| 2026-12-10 | M2 | The user: drop the words entirely (B). Words' only gain was keeping dependents, and M2-M6 rewrite those anyway |
