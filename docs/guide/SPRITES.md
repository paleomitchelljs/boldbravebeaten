# Sprites to generate

Character sprites wanted, and what stands in now. PixelLab rules and budget: `PIXELLAB.md`. Never
`create_character` without the user; animate per `ANIMATION-LEDGER.md`.

## Style (the user, 2026-12-23)
- New figures: `high top-down`, 64 canvas, figure ~57 px, ~35 colours, heavy dark outline, stocky (head ~1/4).
- Style references: the Oct to mid-Nov figures that fit together (Beren, Spawnee, Jabiku, Venril, Xalgoz and the like).
  Never an outlier (Tevax, Warrior_Woman, Farmer, Old_Man), whatever its age.
- Off-style now: the 20 figures of 2026-12-12 (`low top-down`, taller, front-on) and the late-Nov 8 (detail). Not
  remade without the user's call.

## Rule (the user, 2026-12-07)
- Hero art is one hero's own. No NPC, citizen, foe or monster wears it; no two heroes share it.
- Hero art: `data/art.yaml` entries with `hero: <name>` (tevax, beren, cyrus, lorc, krump, spawnee, gowra, jabiku,
  arvir, crusader, dragonborn-blue, orc-warrior, aela, kaladin, dovahkiin, kregon, sorkvild, vivec-alt, thysgnon).
  `tools/validate.js` fails on a breach.
- The exceptions are the heroes themselves as NPCs (`arvir_npc`, `jabiku_dig`: same name).
- A placeholder is a generic base: species art (`lizardfolk-warrior-tan`, `froglok-plain`, `sarnak-figure`, `goblin`,
  `minotaur-large`, …) or a Pixel Crawler kind (`knight`, `rogue`, `wizard`), tinted.
- Unsure (ask): `warrior-woman` (11 NPC uses), `hooded-knight`, `hooded-thief` are `party: true` but unnamed. Not
  marked hero.
- Pre-PixelLab creature sheets retired 2026-12-11 (the user: style clashes): `art/archive/creatures.yaml`, files local.
  Reference for PixelLab generations only. Their wearers moved to the nearest PixelLab figure or to the stock figure.

## Moved off hero art (2026-12-07): done 2026-12-11
All made and wired (`art.yaml` keys below; ledger "Cycle of 2026-12-11"; 112 generations).

| Who | Where | Was | Now | Want |
|---|---|---|---|---|
| Watchman, Man-at-arms | Isdi (`cities.yaml` people) | `crusader` | `barjiy-guard` | Barjiy town guard: steel cap, blue-grey tabard with the prince's banner, spear |
| Militia guard, Knight of the Crown Ring | Iitanii | `crusader` | `iitanii-militia`, `crown-ring-knight` | Iitanii militia: padded coat, kettle helm, halberd; knight in ring-marked surcoat |
| Elf | Zhomelonga | `aela` | `hegemony-elf` | Elf of the Hegemony quarter: long coat, hood down, pale |
| Host knight | Ixiumu | `krump` | `host-knight` | Froglok knight of the Host: lily-pad plate, reed lance |
| Factor Bulale | npc `factor_bulale` | `dragonborn-blue` | `dragonborn-factor` | Dragonborn factor: merchant's coat, ledger |
| Ring cell agent | npc `ring_cell` | `dragonborn-blue` | `dragonborn-agent` | Dragonborn agent, plain hooded cloak |
| Yozha | npc `yozha` (Ritromgago) | `dragonborn-blue` | `dragonborn-priest` | Dragonborn rite-priest, red vestments |
| Shefewule | npc `shefewule` (Ice fortress) | `dragonborn-blue` | `shefewule-ice` | Dragonborn courier in harness, frozen in clear ice (a prop pose) |
| Brother Isandu | npc `lantern_watcher` (Shegambea) | `crusader` | `lantern-brother` | Lantern Order brother: waxed cloak, hooded lantern, tally-stick |
| Duelist | foe `duelist` | `cyrus` | `duelist` | Hired duelist: rapier, slashed doublet |

## Dungeon needs (from the plans' Monsters and NPCs tables; all have stand-ins)
Cost from group 1 (64 px v3): 10 a walker (character 2, walk 8), +6 a fighter (strike ×5, death). Larger figures and
non-humanoids (wyrm, crab, eel, elemental) more: v3 above 90 px 3+, pro rotate from a drawn sprite 10-25, animation
by canvas.
Order: town people first (seen most), then each dungeon's selling figure. Struck rows: made (2026-12-11, rows 1-2 of the
ranking: 6 western townsfolk, 6 recurring monsters; ledger). `tools/bestiary.js` lists the rest as wanted.

| Plan | Who | Want | Stand-in |
|---|---|---|---|
| shegambea | ~~City dead~~ `city-dead` | rain-soaked dead lizardfolk, dark soft hide over bone, faded robes | `lizardfolk-skeleton` |
| shegambea | Marshal Kazhoewu | skeletal lizard knight, green-bronze scale, halberd | `lizardfolk-wight` |
| shegambea | Governor Zhaneyumba | translucent lizardfolk governor, green sash, rope mark | `sarnak-ghost` |
| shegambea | Ishamar | werewolf captain, bronze sun gorget, torn ear, branded foreleg | `werewolf` |
| shegambea | Asmshara | grey-robed human healer, burn-scarred hands | `warrior-woman` |
| drowned_ingouma | ~~Ghoul~~ has `frogfolk-ghoul` | gaunt grey froglok, long claws, milk eyes | `frogfolk-ghoul` |
| drowned_ingouma | ~~Unslept~~ `unslept` | drowned froglok, lake-weed hair | `froglok-zombie` |
| drowned_ingouma | Ombuxe | floating drowned froglok, lake-weed hair | `unslept` |
| drowned_ingouma | Quxamba | ancient froglok king, swollen throat-sac, reed-gold crown | `frogfolk-ghoul-lord` |
| drowned_ingouma | Edembe, Quiwo | ghoul raid-captain with hook hand; tall ghoul herald, green reed | `frogfolk-ghoul-*` |
| ngoumigami | Dune wyrm (the Hourglass) | dune wyrm with a glass belly, scrolls inside | stock |
| ngoumigami | ~~Dried keeper~~ `dried-keeper` | desert-dried lizardfolk mummy in scribe's robes | `lizardfolk-skeleton` |
| ngoumigami | Ewulonga | ghost of an old lizardfolk archivist, green robes, ledger | `sarnak-ghost` |
| ritromgago | ~~Salt crab~~ `salt-crab` | giant salt crab | `lava-beetle` |
| ritromgago | Kin salt-mummy | lizardfolk mummy in white crystal | `dried-keeper` |
| ice_fortress | ~~Frost beast~~ `frost-beast` | pale cold-adapted lizard-hound | `chokidai` |
| ice_fortress | ~~Ice goblin~~ `ice-goblin` | white fur hood, blue lips, bone spear | `goblin` |
| ice_fortress | Snow elemental | packed snow, ice-shard claws | `fire-elemental` |
| inggomi | Lantern warden; Mother Ibexu; Ime; Oumbe | scorched coat and lantern; vast froglok priestess; burned ghoul; dead chorister | `lantern-brother`; `froglok-plain`; `unslept` |
| ihizingo | Marshal Dexenga; Ketta | froglok marshal, bronze scale; muddy woman, spade | `bone-wraith`; `rogue` |
| labyrinth | Umuze; Masha-Dzenga; Mira, Ijucha | colossal horned mother; black scarred bull; blind grey matriarch, young bull | `minotaur-large`; `minotaur-axe`; `minotaur-large` |
| high_road_pass | Mouzriira; Old Tally; Hilth | huge old gnoll; tiny ancient gnoll; old orc in spectacles | `gnoll-white`; `gnoll`; `ambassador` |
| chejeumu, drowned_ingouma | Giant eel | giant black lake eel | `alligator` |
| archive | Drake | fire drake (was `dragon` sheet) | stock |
| archive | Wyvern | wyvern (was `coatl` sheet) | stock |
| archive | Giant constrictor | giant snake (was `snake` sheet) | stock |
| archive | Giant rat | giant rat (was `rat` sheet) | stock |
| archive | ~~Ogre~~ `ogre` (the user's figure, 2026-12-30) | ogre (was `ogre` sheet, cut off) | `hill-giant` small |

## New heroes (the user, 2026-12-30)
Kalazar Kavachi (`bc262598-9d42-4c3b-ad8f-a127f094bf1f`), Ishicktisha (`c2869a95-28fb-466c-a57b-d47ebcd7cf20`), Kreshina (`e7cc1aa6-1240-4d20-9001-2fdd7728d2e3`): 64 px, 8 views,
no clips. Playable, companions of Beren the Bold. Not pulled or wired: ISSUES P30.

## For the user to make (ISSUES P9)
| Plan | Who | Want | Stand-in |
|---|---|---|---|
| user | Vampire | a vampire (no monster yet) | none |
| user | Kawe | Kawe (D8) | none |
| moelra | Moelra's Clearer | human statue | `hu_milestone` |

Generic art used many times (not hero, but thin): `farmer` 42 uses, `old-man` 15, `ambassador` 12. Town people
variants (2-3 per kit) would cut the repetition. Done 2026-12-11 for the western towns: `townsman`, `townswoman`,
`old-woman`, `innkeeper`, `smith`, `stall-keeper` (Townsfolk roles take a list: `citygen.js` gives each head the next).
