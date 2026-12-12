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
| Standard | Tier I spells any caster may learn (Arcane 1+), a few per school |
| Schools | Six (the user, 2026-12-10): Necromancy (death and healing: the user, 2026-12-10, for now), Abjuration (wards, dispel, banish), Enchantment (charms: calm, fear, enthrall), Summoning, Elemental, Mysticism (unlocking, foresight, boons such as haste). Three signatures each, learnable only with the school's feat |
| Known | Learned from a spell book (copy: 60 min, ink and paper) or a town teacher (gold); a list per character. Start: two standard spells per Arcane rank **D** |
| Prep | Out of a fight. Time and components rise with tier (the user, 2026-12-10): I 10 min, II 20, III 40, IV 60 **D**; I commons, II adds a moderate, III a gem, IV a potent **D**; counts rise too. School feats cut both. Makes one prep |
| Preps | No slots, no pool (the user, 2026-12-10). A prep is a good in the pack (a made-up component pouch for one casting); any number, limited by time and components. Casting one in a fight uses it up; only its maker can cast it, and only a caster who knows the spell can prep it (the user, 2026-12-10). No prep, no cast **D**. SP, `spWeary`, `restSP`, Overchannel retire. Backlash stays: d10 + Control against the tier x 2 **D** |
| Components | Goods with `component: {kind, grade, boost}`. Grades: common, moderate, gem, potent. A spell asks for kinds (`blood: 1`, `gem: ruby`); any good of that kind at or above the grade serves |
| Stand-in | A higher grade of the asked kind serves and adds its `boost`: + magnitude (bolts, heals), x duration (boons, banes, wards) **D**. Dragon blood: blood, boost 2 |
| School feats | Each school: Quick Prep (prep time halved per rank, floor 1 min) and Thrift (per rank, one common component waived; rank 2 a moderate) **D** |
| General preps | Feat per form (the user, 2026-12-10): potion (drunk: boons, heals, cures), scroll (read: any spell), talisman (held: wards, boons). Anyone may use one; item action with lead and ticks (old plan 5.1). Prep cost x2 **D** |
| Charge item | Feat (the user, 2026-12-10: enchantments behind feats): prep a spell onto a worn or held item, N charges (3 at rank 1, 5 at rank 2 **D**) at N x components and prep. Weapon: the spell fires on a hit; else an item action. Anyone wielding it uses it |
| Environment | Feat (the user, 2026-12-10: world spells behind feats): binding circle, summoning circle, trap rune; prep a ground, area or ward spell onto a square: a rune (springs on a foe entering) or a ward zone. Lasts a day or till sprung |
| Bind item | Feat (needs Charge item): permanent. Cost x10 components and a gem of the spell's tier. Boons and wards are constant while worn; others recharge 1 charge a long rest **D** |
| Enemy casters | `monsters.yaml` `spells:` (prepped), loot `pouch` (components by the zone's grades) and `book` (a spell book: its spells copyable) |
| Sources | Common: most zone loot, shops, beasts (bone, hide as scales, hair). Moderate: region tables (`items.yaml` tables by zone). Gems: hoards, mines, Iitanii and Isdi shops. Potent: bosses' own drops |

## Reagents (the user, 2026-12-12)
Goal: reagents as in Elder Scrolls alchemy and the old words: a reagent does the same thing in every spell, a logic
under the effects; never spelled out in a menu; in-game books on it later, not at the start.

| Part | Rule |
|---|---|
| Slot | Unchanged: a spell asks for kinds (`blood`, `stone/2`); any good of the kind at or above the grade fills it |
| Trait | `items.yaml` `components.traits`; a good's `component.trait`, one each; rare and potent reagents several (`traits`, the user 2026-12-12: 16 goods, two or three). 49 of 56 carry one or more; the plainest commons none |
| Effect | Same in every spell: ember, rime, spark, venom, grave afflict burning, frostbite, shocked, poisoned, withering on whoever the blow hits; potent +1 mag; wild +2 mag, backlash +2; lasting beats x1.5; far +2 range (ranged only); quick ticks x0.8; keen +1 contest; steady backlash -2; mending 3 stamina to the caster on casting **D** |
| Stacking | Each trait once a prep **D** |
| Prep | Key `id[+boost]~good.good`: the trait-bearing goods used. Charges, binds, monster preps: none **D** |
| Shown | The cast's label names the reagent (`Fire Bolt (ash twig)`); its effect never. The prep picker lists goods by kind as before |
| Later | Books naming traits; a skill (Alchemy) to read a reagent; spells' kind lists made to follow the traits |

## Steps
Each: tests and validate pass; PROVISIONAL numbers in `rules.yaml`/`config.js` with evidence in `sim/FINDINGS.md`.

| # | Step | State |
|---|---|---|
| M1 | Components: goods with `component`, the grades, the user's lists; loot tables by zone and grade; shop stock; beast and boss drops | done |
| M2 | Spell list: `spells.yaml` rewritten as named spells (standard and signatures) on the shape handlers; grammar, word feats, noun finds removed; monster `nouns`/`powers`, trinket `power`, tradition `match` moved to spell ids; tests rewritten | done |
| M3 | Known and prepped: character state, prep (time passes, components spent, stand-in boosts), preps as goods, cast from a prep; SP retired; spell book screen | done |
| M4 | Schools: feats remapped (signatures, Quick Prep, Thrift) | done |
| M5 | Enemy casters: prepped lists, pouches, books; AI casts (old plan 2.1) | done |
| M6 | General preps (potion, scroll, talisman feats) and charge item (weapon on-hit, item action); item use in a fight (old plan 5.1) | done |
| M7 | Environment feats: binding and summoning circles, trap runes, ward zones (`ritual.js` `prepare` folds in) | done |
| M8 | Bind item | done |
| M9 | Sims: caster tiers (old 2.3); component supply per zone over a crawl | done (measured; no change) |

## Unsure (say if wrong)
- General preps cost x2 a personal prep.
- Preps live on their maker (`c.preps`), not in the shared pack; a new hero sets out with 2 of each spell known.
- Channel (no pools left) pours the caster's stamina into an ally.

## Log
| Date | Step | Result |
|---|---|---|
| 2026-12-09 | M1 | `items.yaml` `components` (17 kinds; grades 1 common, 2 moderate, 3 potent: gems span all three, not a fourth grade). 56 goods carry `component`: 35 old components, parts and the rough garnet graded, 21 new (the user's nine commons less salt, quartz; spider venom, troll blood, obsidian, moonpetal, blackroot, amber, jade; ruby, sapphire, diamond; dragon blood, griffon feather). Drops: spiders venom, trolls troll blood, griffons feathers, Dragon Lord blood, wolves pelts, ghosts ectoplasm. Loot: `pouch_common` in every humanoid purse; `purse_fire` (obsidian, amber), `purse_swamp` (moonpetal, jade), `purse_jungle` (blackroot, jade); gems in troll and barrow hoards. Shops selling herbs stock the commons and quartz; four markets their region's moderates. `Items.componentServes` (stand-in boost = grades over the asked one). `tests/components.test.js` |
| 2026-12-10 | M2 | The user: drop the words entirely (B). Words' only gain was keeping dependents, and M2-M6 rewrite those anyway |
| 2026-12-10 | Design | The user: prep time and components rise with tier, feats cut them; no slots: preps are goods, components the limit; schools Necromancy, Abjuration, Enchantment, Summoning, Elemental, Mysticism (healing maybe Necromancy's) |
| 2026-12-10 | M2 | `spells.yaml`: `schools`, `shapes`, `elements` (the old nouns' damage and after-effects), 75 `spells` (Elemental 19, Necromancy 13, Abjuration 14, Enchantment 7, Summoning 8, Mysticism 14; 3 signatures each; components by tier: I commons, II + a moderate, III + a gem, IV a potent and a fine gem). Magic: words tree, verb/noun/mod grammar, `c.nouns` gone: casters know `c.spells`; monsters list `spells`; powers `{spell}`; books `teaches: {spells}`; tradition feats match `{spell, school, shape, aim, elem}`; rituals take elements of known spells. Spell points kept for now: `CONFIG.magic.tierCost` (3/4/6/8, PROVISIONAL) till M3. Battle menu: school, then spell. Lost: free modifiers, area wither, Summon + Bind (magic HANDOFF) |
| 2026-12-10 | Design | The user: healing stays in Necromancy for now; a prep is cast only by its maker, and prepping needs the spell known; general preps (potions, scrolls, talismans), world spells (binding and summoning circles, trap runes) and enchantments (charges on an item, permanent etching) each behind feats |
| 2026-12-10 | M3 | Spell points, `spWeary`, rest refills and `tierCost` gone. `CONFIG.magic.prep` (PROVISIONAL): minutes I 10, II 20, III 40, IV 60; school feats' old `cost` cuts a quarter a point, gear `prepCut` (Necromancer's Amulet 0.3, Skullcap 0.2), Familiar 0.15 a rank, floor a quarter. `Magic.prepPlan` picks the least serving good a unit (or the chosen stand-in; its boost: + magnitude, + beats); `Town.prep` spends the party's component goods and the time; preps on the maker, `c.preps {id or id+boost: n}`. Casting spends one; none, no option (Overchannel: 2 harm a tier). Backlash d10 + Control vs tier x 2. Monsters carry 3 of each spell (M5 replaces); new heroes 2. Rituals cost no SP; Prepare spends a prep. Character sheet: Spells tab (by school, components, stand-in picks, Prep). Channel: stamina to an ally |
| 2026-12-10 | M4 | Six school trees (`magicNecromancy`, `magicAbjuration`, `magicEnchantment`, `magicSummoning`, `magicMysticism`, `magicElemental`; Devotion and Affinity folded in), all in the magic tier group. School feat (`school:`; Necromancer, Abjurer, Enchanter, Summoner, Mystic, Elementalist) gates learning signatures (`Magic.cannotLearn`; a book keeps a signature back; validate checks presets). Quick Prep (`quick`: x0.5 a rank) and Thrift (`thrift`: waive a common, rank II a moderate; `use: 'waived'`), 2 ranks each, novice. Old `cost` remapped: Hexer gone, Blessing ally boons x2 beats, Cleansing wards x2 beats only, Firestorm +2 mag, Call Back `quick: 1`. Spawnee takes Elementalist; Tevax Necromancer and Mystic (+2 bonus feats) |
| 2026-12-10 | M5 | Monster `spells`: a list prepped by tier (`CONFIG.magic.prep.monster` I 3, II 2, III 1, IV 1) or a map `{spell: preps}`. A fallen caster's pouch: each unit of each spell it knows at `CONFIG.magic.pouch.perUnit` 0.25, the least good serving it (`Magic.leastGood`); `pouch: false` on drakes, the dragon, the efreet. `book`: a good or `{good, chance}`; nine casters' books (`book_*`, items.yaml). Books are copied, not used up: an hour, 1 ink and 1 paper a spell (`CONFIG.magic.copy`); old primers too. AI casting already from preps (M3), so plan 2.1 closed |
| 2026-12-10 | M6 | `CONFIG.magic.forms`: potion (Brew Potions; boon, restore, ward; on the user; 5 ticks), scroll (Scribe Scrolls; any spell), talisman (Make Talismans; ward, boon; on the user; no free hand). Cost x2 time and components. Key `form:id[+boost]` in `c.preps`; any holder casts it, no backlash; `Town.givePrep` hands one over. Charge Item (was Imbue; 3 charges, 5 at rank II; `CONFIG.magic.charge`): `item.charged {spell, n}`; a weapon's bolt or bane fires on a hit (`Magic.chargedHit`, the wielder's contest), else an item power (`powerSources`); no recharge. Spells tab: form buttons, Charge select, carried forms with Give. Ritual craft branch: Brew Potions, Scribe Scrolls, Make Talismans, Charge Item; Archmage's Seal needs Charge Item |
| 2026-12-10 | M7 | `CONFIG.magic.lay`; `Town.lay(world, c, kind, key)` on the map square the party stands on: trap rune (Trap Runes; a rune prep; hidden, springs on a foe, gone when sprung), ward zone (Warding; a ward prep; party within 2 at a fight's start warded x2 beats), binding circle (Binding Circle; salt, salt, silver/2; outsiders within 1 rooted 3 beats), summoning circle (Summoning Circle; salt, clay, silver/2; the owner's summons from inside: bound, x2 beats). Each lasts a day (`world.laid`). `Battle` layLaid / writeBackLaid. Spells tab: Lay here. Ritual Prepare kept (laid on the party, not the map); its ritual components still apart |
| 2026-12-10 | M8 | Bind Item (expert, needs Charge Item; Archmage's Seal now needs Bind Item). `CONFIG.magic.bind`: 10x the prep's components and time, a gem of grade by tier (I-II 1, III 2, IV 3). `item.bound {spell}` replaces a charge. Boon or ward: on for the whole fight from its start while worn or held (`Magic.applyBound`, 999 beats). Other spells: a power once a long rest (`powerSources`, recharged by `rechargeAll`). Spells tab: Bind into |
| 2026-12-10 | M9 | `sim/components.js` (new): foes' component drops a clear, and preps they buy. Commons plenty where humanoids are; moderates none from foes in tier I-II places but the sewer; gems only in Exeomo's citadel. Caster tiers (`tools/tiers.js`): 5 of 8 on tier, 3 one off each way. FINDINGS "Magic M9". No numbers changed |

| 2026-12-12 | Reagents | Traits (13) on 49 goods; `Magic.reagentTraits`, prep key `~with`, `makeOption` applies, `afterHit`/`elementBlow` afflict, backlash mod, mend. `tests/reagents.test.js` |
