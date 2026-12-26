# Calendar (World 5.0)
Status: built; names, month lengths ruled fine (the user, 2026-11-30); start date, weekly sale drafts. Data `data/calendar.yaml`; module `src/game/calendar.js` (`BBB.Calendar`); test `tests/calendar.test.js`.

## Model
- Clock was already kept: `world.minutes` (starts 08:00 day 1), `world.day = 1 + floor(minutes/1440)`, `World.advance`. Steps, search, rest (camp 8 h, inn to 08:00), left-for-dead (3 days) all advance it. No new state; no save change.
- Date = `start` + `world.day - 1`. Moon = cycle day of the same index. Parts of day from `parts`; `World.isNight` now asks the calendar (dusk-night 21:00-05:00, as before).
- Bible: year 10000 of the reckoning (`brief/BRIEF.md`); "each new moon" (`reconcile.md`, `uvue.md`, `part_sharjavar.md`); Moon Night, wolves men at each full moon (`dungeons_dead.md`, Shegambea). Months, month names, lengths: none; drafted. 12 x 30 days, one lunation a month (new moon day 1, full day 16).
- Not built: weather (Omomi's stormy night waits for a plan; a rule key or a `weather` cond can hang off the same days), dawn respawns (Ritromgago Nine, nombangom door: use `{part: dawn}` or a cond; the respawn logic is the dungeon's).

## Data keys (`calendar.yaml`)
| Key | Meaning |
|---|---|
| `era`, `start {year, month, day}` | Name; the date of world day 1. |
| `months [{id, name, days}]` | Year = sum of days. |
| `moon {cycle, offset, phases [{id, name, from}]}` | A phase runs from `from` to the next `from`; first at 0. |
| `parts [{id, from}]` | Hours; last runs through midnight; needs `night`. |
| `cycles {id: n}` | Counter 1..n, 1 on day 1. |
| `events {id: {name, note, rule, night}}` | Named day/night. |
| rule keys (all must hold) | `every` + `offset` (day index mod every; day 1 = 0), `moon` (phase id or list), `month` (id or 1-based number, or list), `day` (of month), `year`. |
| `night: true` | The night of that date: 21:00 to 05:00 next morning (small hours belong to the evening's date). |

## Conds (`src/game/conditions.js`: topic `requires`, `hide`, exits, `reveal`, `opensWhen`, `join`, trader `req`)
| Form | Holds |
|---|---|
| `{calendar: id}` / `[ids]` | The named day (night event: that night, after dusk) is now; list = any. |
| `{night: true|false}` | Night part now / not. |
| `{moon: full}` / `[..]` | Today's moon phase. |
| `{part: dawn}` / `[..]` | Part of the day. |
| `{cycle: ihizingo_night:9}` / `[..]` | Cycle counter equals n. |
`not` and `any` compose. Validator (`Content.validate`, `tools/validate.js`) checks months, start, moon, parts, cycles, events and every cond id.

API: `Calendar.dateOf`, `moonOf`, `partOf`, `isNight`, `cycleOf(world, id)`, `event(world, id)`, `eventsNow`, `nextEvent(world, id)` (days; 0 = today or tonight), `dateText`, `describe`.

## Where day and night count (the user, 2026-12-26)
| Where | Rule |
|---|---|
| Dungeon (a place without `open`) | No day or night: people and monsters are always there, always as they are (a werewolf is a werewolf). The validator refuses `night`, `part`, `moon` and night events on a legend `npc` or `monster`, and on its topics. `cycle` and `day` stay |
| Overworld | May: vampires and werewolves only at night, more undead and livelier ones at night (ISSUES N11) |

## UI
Date in the game bar (tooltip: moon and any named night), the camp notice, the journal header.

## Events by plan
| Event | Plan | Rule | Use |
|---|---|---|---|
| `moon_night` | `dungeons/shegambea.md` | full moon, night | wolves as men; Ishamar answers; silver kill; quest "Moon Night" |
| `new_moon_night` | `shegambea.md` (black barges), `high_road_pass.md` (Weighing Night) | new moon, night | |
| `ihizingo_night_1/4/7/9/11` + cycle `ihizingo_night` | `dungeons/ihizingo.md` | every 11 days; night index = cycle | the other six nights use `{cycle: ihizingo_night:n}` |
| `assay_sale` | `dungeons/drowned_ingouma.md` | every 7th day, night (draft) | Edembe's raids; salvage purchases need not set it |
| (none) | `nombangom_catacombs.md` dawn door | `{part: dawn}` | door `opensWhen`; a door, not a person, but inside: ask before building |
| (none) | `ritromgago.md` Nine respawn | a day counter (not `part`: inside) | dungeon logic |
| (none) | `omomi.md` stormy night | wants weather | open |
