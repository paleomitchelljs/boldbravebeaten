# Bold Brave Beaten (working title)

Browser party RPG: old first-person CRPG feel, tabletop rules. No dependencies, no build step. Content: YAML in
`data/` (schema `docs/guide/DATA.md`).

## Start
0. `git fetch`; merge `origin/main` if it is ahead, before any work. Cloud and local sessions share `main` (2026-12-27: two art plans
   built side by side). A push that fails is the first line of the reply.
1. `HANDOFF.md`: tracks, next step each, last commit.
2. `docs/GOALS.md` (what each track is for), `docs/ISSUES.md` (every open item, all tracks), track `BUILD.md` (steps).
   - World `docs/world/`: overworld, towns, followers, dungeons. Art: `ART-PLAN.md` only. Dialogue: `VOICES.md`.
   - Melee `docs/melee/`: combat rules, AI, tuning.
   - Magic and items `docs/magic/`: spells, healing, items, crafting, gear art.
3. `docs/guide/`: `FILES.md` (every doc), `TOOLS.md` (commands), `PIXELLAB.md` (access, rules, budget), `DATA.md`,
   `ANIMATION-LEDGER.md`.

**"Read handoff and continue"** = do `HANDOFF.md`'s "Next step", then the one after, until done or blocked.

**After every push:** tick the track BUILD, update `docs/ISSUES.md` (delete closed rows, add new ones), set `HANDOFF.md`'s commit line
(`git log -1 --format=%h`) and rewrite its "Next step" so a fresh session can act on it with no other prompt.
Never end a session with `HANDOFF.md` stale. New doc: put it in guide or a track; add it to `FILES.md`. Superseded or done plans, prompts and docs: delete them (git keeps them); don't archive.

**Writing:** terse, direct, non-explanatory. Lists and tables. Detail goes in reports. Player-facing text: the style guide in auto-memory `writing_style.md` (plain peer prose, real subjects, active voice, direct claims, few em-dashes, no listed tics).

**Git:** commit and push without asking (the user, 2026-11-29: personal project, commits revert).

## Aims
- Classless. Gear, preparation, knowledge, roleplay over level. Fights lethal and fast. Power = react more, last
  longer, mitigate; never more HP. Armor king in melee. Magic learned, risky, feat-heavy. Train anytime out of combat.
- Balance is differentiation, not parity. Hard counters fine. Every style needs a setting. Combat, sneaking, talking
  are equal settings.
- The bible wins: any existing place, map, name, NPC, quest or faction may be redrawn, renamed or dropped to match
  it (the user, 2026-11-29). The land too: the bible and its GIS layers are the goal; the game map's terrain shifts as
  far as needed to fit them, never the sites to fit the terrain, unless there is a concrete reason (the user,
  2026-11-29).
- No save compatibility (migrations, version steps) until the HANDOFF work is done (the user, 2026-11-29).
- No setting in code. Content in `data/`. Game bible: `notes/bible/` (local, git-ignored; repo is public). Cite it;
  don't paste its plot into committed docs.
- Design docs (Philosophy, Mechanics Outline, Specifics) are drafts.

## Rules
- Data, not code: authorable things are YAML read through `Content` (`src/data/content.js`).
- Layers: `src/rules/` (no DOM), `src/game/` (no DOM), `src/ui/`. Rules and game run in Node.
- Before finishing: `node --test`, `node tools/validate.js`. Didn't look at a CSS/view change: say so.
- Departures from design docs: `data/rules.yaml` or `src/rules/config.js`, TUNED or PROVISIONAL, in
  `CONFIG.provisional`, evidence in `sim/FINDINGS.md`. Specifics tests use `asWritten()`.
- UI: intuitive over numerical (the user, 2026-10-25, restated 2026-12-23). No lines of odds, harm or breakdowns on
  screen; a number only where it decides a choice (a cost, one chance), detail on hover.
- No unearned info dumps (the user, 2026-12-26): a screen, menu or start doesn't tell lore the player hasn't met. Show
  it (a map, a picture, a name); what a place or person is comes from walking there and asking.
- AI sees only what its character sees. Weapons via `Items.weaponStats`. Tune fundamentals, not single monsters.
- PixelLab: never `create_character`; animate only per `docs/guide/ANIMATION-LEDGER.md`; spend only in a set budget.
- Settlements are open-world clusters of buildings (kits, streets, walls), walked on the overworld itself: no separate
  town maps, no picture or decor item standing for a city, town, village, ruin or dungeon site; a dungeon may instead lie underground behind a surface entrance (the user, 2026-11-29).
- New sprite for a placeholder enemy: change the enemy to fit the sprite, wire it, check its tier.

## Terms

| Term | Meaning |
|---|---|
| Tick | Fight time unit. Lowest clock acts (ties: SPD, then a d10). |
| Action | Done when your clock comes up; ticks go on your clock (one-handed swing 10). Lead before effect, recovery after. Waiting is an action. |
| Reaction | Out of turn, ticks on the reactor's clock: block, parry, dodge, opportunity strike, riposte, cover. Not past `overreach`. |
| Beat | Every `beat` ticks: bleeding, regeneration, durations, terrain, holds, auras, joins. |

No rounds, turns, AP. Exploring/social: *step*, *move*, *topic*. Difficulty: Tier I-IV.

## User
R and Stan; reasons by simulation. Wants plain positions, defended; say when unsure. Draft-stage project.
