# Goals

What each track is for. Game aims: `CLAUDE.md` "Aims". Steps: each track's `BUILD.md`. Open items: `docs/ISSUES.md`.

## Standing rulings (the user)
| Date | Ruling |
|---|---|
| 2026-11-29 | The bible wins: places, names, NPCs, quests, factions, land may be redrawn to fit it; sites keep the bible's coordinates, the land moves |
| 2026-11-29 | Settlements are open-world clusters of buildings; no town maps, no picture standing for a site |
| 2026-11-29 | No save compatibility or migrations until the HANDOFF work is done |
| 2026-11-30 | Balance in broad strokes only; retiers wait |
| 2026-12-05 | Take each plan's defaults without asking; world built and populated first, encounters and quests later |
| 2026-12-07 | Hero art only on heroes (`docs/guide/SPRITES.md`) |
| 2026-12-12 | Reagents: one trait each by default; rare and potent ones several |
| 2026-12-19 | Levels join by slopes: no drops, no ropes; few text labels on the land |
| 2026-12-20 | No temporary patches: a fix lands whole |
| 2026-12-23 | Screens intuitive, not numerical (`CLAUDE.md` Rules). No figure remade without the user's call |
| 2026-12-26 | People open with a short hello; each people talks its own way (`docs/world/VOICES.md`) |
| 2026-12-26 | No day or night inside dungeons: people and monsters always there, always as they are. Overworld: vampires and werewolves only at night, more undead then (`docs/world/CALENDAR.md`). Shegambea counts as inside: its pack are wolves at any hour, no Moon Night |
| 2026-12-26 | No unearned info dumps, at the start or anywhere: names and pictures first, lore met in play. Start cities are three names on a small map |
| 2026-12-27 | All game text in plain prose: no saga inflection, no alliteration for its own sake |
| 2026-12-27 | People whose faction refuses every new party (the grave cult, some kobolds, cinder goblins, fire giants) stay so |

## World (`docs/world/`)
- W1 drawn to the bible: regions, sites, roads, terrain from its GIS layers (`OVERWORLD.md`).
- Cities, towns, villages walked on the overworld; dungeons on the surface or underground behind a surface door.
- Every dungeon from the bible, each area playable three ways: combat, sneaking, talking (`DUNGEONS.md`).
- Then quests on the built places (the set-never-read flags are their hooks).

## Art (`docs/world/ART-PLAN.md`)
- Grounded, muted earthy mid-tones; chunky hand-painted clusters; clear elevation; figures read over the ground.
- Anchors: the Oct to mid-Nov figures (`docs/guide/SPRITES.md`), map-object trees and props, Isdi's whole-picture buildings.
- Buildings and doors at a figure's scale; any two grounds meet cleanly; every ground has its own rock.
- PixelLab: never `create_character`; spend only in a set budget (`docs/guide/PIXELLAB.md`).

## Melee (`docs/melee/`)
- Lethal and fast; armor king; power is reacting more, lasting longer, mitigating, never more HP.
- Targets: first blow wins 50-60% of mirrors; ≤ 0.5 heroes dead a fight; a lone hero falls to 3-4 foes; ≥ ⅓ of
  humanoid fights end by break or yield; each damage kind best on its own ground.
- Combat UI as Baldur's Gate 3 (the user, 2026-12-12): choose the action; the move to make it is queued for you.
- One ruleset, two ways to command (the user, 2026-12-14, 2026-12-30), a toggle in the menu: Turn mode, the player runs every hero every turn; Single character, one hero, everyone else in real time between the player's turns (no name cards, no pauses), switch at will. A small fixed pane: the weapons on top, eight buttons two by two, a tap does it; a list only under a button with several ways. No aim to pick: a hero's blow goes where the AI would aim it.

## Magic and items (`docs/magic/`)
- Prepared spells (`OVERHAUL.md`, the user 2026-12-09): spells known, prepped out of a fight from components, cast
  from the prep. Six schools, three signatures each. Feats cut prep time and cost, make potions, scrolls, talismans,
  charged and bound items, runes and wards.
- Components by grade: commons everywhere, moderates by region, gems, potents from bosses; a finer one stands in and
  boosts.
- Reagents (the user, 2026-12-12): each does the same thing in every spell, as in Elder Scrolls alchemy; never
  spelled out in a menu; books on it later.
- Casters hold their own against archers (the user, 2026-12-12); spells reach far by default, touch spells stay.
- Items change what a bearer can do, never their pool.
