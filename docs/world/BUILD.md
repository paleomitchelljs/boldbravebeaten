# World build

Goals: `docs/GOALS.md` "World". Open items: `docs/ISSUES.md`. Full step text to 2026-12-12:
world-PLAN.md (git history).

## Done
| Phase | What | When | Reference |
|---|---|---|---|
| 1 | Overworld layout: sites, tiers, roads, terrain classes, levels, entrances, followers, keep slots, content audit | 2026-11-29 | `OVERWORLD.md`, `AUDIT.md` |
| 2 | Overworld art list and budget; ground sets, settlement kits, dungeon doors | 2026-11-29 | `ART.md` |
| 3 | W1 built: 58+ sites, roads, bands, walked city plans, starts, followers, encounters by region, checks, world finish (3.10) | 2026-11-30 | `CHECKS.md`, `METHOD.md` |
| 4 | Dungeon plans: 20 drafts, cross-plan rulings; per-plan rulings by default (2026-12-05) | 2026-11-30 | `DUNGEONS.md`, `dungeons/*.md` |
| 5.0 | Calendar | 2026-11-30 | `CALENDAR.md` |
| 5.1 | All 14 dungeon rows built (Ingouma 3-4, Labyrinth 3-4 included); flags tidy (`tools/flags.js`) | 2026-12-05 to 12-12 | `DUNGEONS.md` table |
| 6.1-6.4, 6.6 | Town art: Isdi fixes, walls and roofs, verges on every paving set, art pass pilot | 2026-12-07 to 12-11 | `ART.md` |
| Art | Art improvement S, A, B, C, R, G; playtest bugs; doors, windows | 2026-12-08 to 12-12 | `ART-IMPROVEMENT.md` |
| Light | Carried light indoors, map lights, `look.lit`; no circle outdoors | 2026-12-11 | `tests/light.test.js` |
| Map | World map tab; crossing between open places keeps the view | 2026-12-12 | `tests/ui-cross.test.js` |
| Start map | New Game's start cities: three names on a small map of the land (coast and country, no sites), no text (the user) | 2026-12-26 | `create.js`, `tests/ui-node.test.js` |
| Info dumps | Entry and building lines only what is seen on arriving (102 trimmed); Standing lists only factions met or heard of; tagline gone (the user) | 2026-12-26 | `Factions.known`, ISSUES P27 |
| Mountains | Granite mountains: the draft's cliff on every tier and the canyon, bare rock tops (`bedrock`), `#` laid in 2x2 blocks again (replaces F4's rock masses) | 2026-12-16 | ISSUES P14 |
| Edges | Walking along an edge between places: per-square picks keyed on open-world squares (`Explore.origin`, scene `worldAt`), so ground, scatter and prop jitter don't shift at a crossing; next place's mountains, building signs and tall props drawn past the edge at the inside margin | 2026-12-16 | `tests/open-places.test.js`, ISSUES P2 |
| Editors | `tools/editor.js`, `editor.html`: map (overworld cell, dungeon) and character editors, saving into data/ | 2026-12-16 | `tests/yamledit.test.js`, ISSUES P15 |

## Open
| # | Step | State |
|---|---|---|
| 5.2 | Cold rule (Ice fortress; with melee: `OVERWORLD.md` §6) | done 2026-12-19 (rules.yaml `game.cold`; fur gear at Tsitnii; review D1 in ISSUES) |
| 5.3 | Quests on the built places: the 124 set-never-read flags (`node tools/flags.js`) are the hooks; plans' "Not built" lists | after 5.2 |
| 6.5 | Sprites (`docs/guide/SPRITES.md`): group 1, rows 1-2 done (258 gens); rows 3-4 wait on the user's ranking and budget | waiting |
| 6.7 | Art pass roll-out (≤ 1000): mostly done by ART-IMPROVEMENT; close or name sets | closed by Claude 2026-12-19 (ISSUES D6): the art hold supersedes it |
| 6.9 | Zones (`ZONES.md`, the user, 2026-12-16, ≤ 500): 23 EQ zones as bands, canopies walkable, 6 grounds, 40 props; 216 spent. Waits on the user's look (P16) | doing |
| 6.10 | EQ dungeons (`EQ-DUNGEONS.md`, the user, 2026-12-17, ≤ 500): six dungeons to six EQ zones (maps, tilesets, props), a quest a zone from two ways in, three linking quests, zone book. Waits on the user's look (P18); pace on the traced maps open | doing |
| 6.8 | EQ biome pass (`ART-IMPROVEMENT.md` E, ≤ 600): E1-E3, E7, E8 done (jungle floor, desert sand, grass, road, hill, slate, 15 objects); E4-E6, E9 open; structure F1-F3 done (groves, clean edges, building grade), F4 replaced by granite cliffs (2026-12-16), F5-F6 open | doing |
| 6.11 | Art revision (`ART-REVISION.md`, the user 2026-12-20, 2026-12-26 ≤ 2500): ground and cliffs done; Isdi pilot (walls, buildings) built; roll-out to 8 towns and the villages waits on P28 | pilot done 2026-12-26 |
| 6.12 | Notes (`NOTES.md`, the user 2026-12-20): `note` split into read, look, event and act; all 180 rewritten | done 2026-12-20 (P24: the user to look) |
| 6.13 | Voices (`VOICES.md`, the user 2026-12-26): peoples and major speakers told apart from transcript counts, history hinted at; Venril only in the Green Hall, always there (no day or night in dungeons, `CALENDAR.md`) | done 2026-12-26 (P26: the user to read) |

Per dungeon build pattern: overworld marks on the layout site (`@` blocks on the even grid, `parity: 0`; 2x2 door blocks
in 2-thick walls); interiors relinked and repopulated per the bible; maps kept unless broken; NPCs for the court;
docile groups where a fight is not the point; tiers checked; plan "Built" section; `DUNGEONS.md` row; FINDINGS.
