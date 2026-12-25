# Action bar (the user 2026-12-19; built 2026-12-19)

A hero's own bar of slots, set with base actions, spells and feat actions; symbols, not words. Replaces the 8 fixed
buttons (`BAR`, `src/ui/views/battle.js`) as their default layout. Mockup: https://claude.ai/artifact/JnvPyJcoAHt4UGyH6zxbka (HANDOFF "Links").
Status: built (A1-A8 ruled as drafted, the user 2026-12-19). Since 2026-12-25 (the user: simpler blows) the pane opens
on a fixed row: Quick and Powerful toggles over Thrust, Swing, Shoot, Cast, Move, Ready and the context slot; the
hero's 10 slots fold under More (M). A blow slot strikes in the mode the toggles set. Code: `src/game/actionbar.js` (refs, presets, default,
palette), `src/ui/views/battle.js` (`slotWays`, `barView`, `contextWay`, `barPalette`), `src/ui/game/icons.js`
(`actionIcon`, bitmaps), sheet tab `src/ui/game/charsheet.js` `barTab`. Data: `data/icons.yaml` `actions`, `elements`,
`schools`, `shapes`. Tests: `tests/actionbar.test.js`, `tests/ui-lead.test.js`. gm.html keeps the 8 fixed buttons.

## Now
| Piece | Today |
|---|---|
| Bar | 8 fixed kinds: Thrust, Swing, Shoot, Cast, Maneuver, Gear, Other, Move; icon + word + cost + key |
| A kind with several ways | opens a list in the pane (Cast by school, two weapons' thrusts) |
| Weapon | chips over the bar pick whose blows Thrust, Swing, Shoot are |
| Prone | Stand up button above the bar |
| Wait, Again | buttons under the bar |

## The bar
| Rule | Draft |
|---|---|
| Slots | 10 (keys 1-9, 0), two rows of 5 (the pane is narrow on desktop too) |
| Per hero | saved on the character (`c.bar`: slot refs); a new hero gets a default from its kit |
| Face | symbol only, 24 px (12-px pixel bitmaps at 2x). Key number top-left, ticks bottom-right (small). Word only in the tooltip / long-press. Setting `labels: on` adds the word under the symbol |
| Fixed, not in slots | Wait and Again (pane foot); the weapon chips; the target strip |
| Context slot | one slot left of the bar, filled only when it matters: Stand up (prone), Break or Tear free (held, webbed), Pick up (disarmed, weapon at feet), Draw (empty hands). Empty otherwise |
| States | ready (ink); can't now (dim, reason in tooltip: "no one in reach"); not known / no prep left (hollow outline); chosen (gold frame); spent stamina (red tick count) |
| Press | as now: a tap does it on the target shown; a second tap on the map's figure confirms where a target is still wanted; a group slot opens its list |

## What a slot holds
A slot is a ref, resolved each turn against `legal` (`commandModel`); nothing is stored but the ref.

| Ref | Example | Resolves to |
|---|---|---|
| `motion:<m>` | `motion:thrust` | thrust, swing or shoot with the weapon chosen in the chips, in the toggles' mode (a two-handed swing is the swing) |
| `action:<type>` | `action:shove`, `action:bandage` | `D.ACTIONS[type]` if legal |
| `spell:<id>` | `spell:fire_bolt` | that spell (prepared, or castable from the book) |
| `group:<k>` | `group:cast`, `group:maneuver`, `group:gear` | today's list for that kind (▸) |
| `item:<good>` | `item:healing_draught` | Drink of that good (count on the face) |

Feat actions (Whirlwind, Rally, Vanish, Feign death, Demoralize...) are `action:` refs; a feat not taken makes the slot
hollow, not missing, so a planned bar survives a respec.

## Symbols
12 × 12 one-colour pixel bitmaps in `src/ui/game/icons.js` (the current set's style), tinted by kind:

| Kind | Tint | Symbols (draft names) |
|---|---|---|
| Blows | ink | thrust (point), swing (arc), shoot (bow) |
| Body | ink | punch (fist), kick, shove (two arrows), trip, grapple (hands), pin, throw, disarm, shield bash, clinch, break free |
| Wits | brass | bait (mask), read intent (eye), demoralize (skull), name weakness (target), feign (lying figure), vanish (fading figure) |
| Lead | brass | rally (banner), command (pointing hand), to your feet (up arrow) |
| Self, gear | muted | move (boot), stand (up), draw (blade out), ready main, pick up, drop, drink (flask), bandage (cross), cauterize (flame) |
| Spells | the form's colour | the element's glyph (17 elements; none: magic) in a frame by school (abjuration square, elemental round, necromancy pointed, enchantment octagon, summoning ring, mysticism diamond), frame washed and glyph drawn in the form's colour |

EverQuest's way (the user 2026-12-19): spells of a kind share a symbol; colour says what a spell does. Glyph = element
(every fire spell the flame). Colour = form, from the spell's `shape` (`data/icons.yaml` `shapes` → `forms`): at range
(bolt) red, area (area, ground, wall, terrain) orange, heals (restore, revive, give) green, wards (ward, rune, dispel,
banish) blue, boon (boon, channel) yellow, bane (bane, mind, drain) purple, summons (summon, raise) teal, utility (see,
blink, none) grey. Spells alike in element, school and form look alike (fire bolt and a stronger fire bolt). The
palette shows the colour key over the spells. (Tried and dropped the same day: a shape mark and tier pips to make each
spell unique.) Symbol choice lives in data (`data/icons.yaml` `actions:`, `elements:`), bitmaps in code.

## Setting the bar
| Where | How |
|---|---|
| Sheet, new tab "Bar" (out of a fight) | the 10 slots over a palette of everything the hero has (blows, actions, spells, feats, carried drinks), grouped as the tints; tap a slot then a palette symbol, or drag (desktop); a slot's ✕ clears |
| In a fight | long-press / right-click a slot → the palette as a pop-up; free (no ticks) |
| Presets | Default (from the kit, below), Classic (today's 8 kinds), Empty |

Default from the kit, in order: the chosen weapon's blows (thrust, swing or shoot), Cast group if Arcane, the
first 2 prepared spells, the hero's feat actions, Maneuver group, Gear group, Move. Filled up to 10.

## Keys
1-9, 0: the row's buttons, then the slots when More is open. Z: Quick. X: Powerful. M: More. Tab: next target. U: the context slot. E: Wait. R: Again. Esc: back from a list. Shift+1-0 (later): a
second bar.

## Build (done 2026-12-19)
1. `c.bar` refs; `resolveSlot(ref, model)` in `src/ui/views/battle.js`; Classic preset reproduces today's bar
   exactly (UI test: same buttons, same order).
2. Bitmaps: ~30 actions, 23 elements, 6 frames; `data/icons.yaml` maps.
3. Bar face and states; context slot; labels setting.
4. Sheet "Bar" tab and palette; in-fight long-press.
5. Default-from-kit; save; phone two rows; ui-node tests (every preset renders for every preset hero).

## Rulings (all as drafted, the user 2026-12-19)
| # | Question | Ruled |
|---|---|---|
| A1 | Slots | 10 |
| A2 | Per hero, or one bar for the party | per hero |
| A3 | Symbols only by default, words as a setting | symbols only |
| A4 | Spells: element glyph in a school frame, or one symbol each | element × school |
| A5 | Groups (Cast ▸, Maneuver ▸) allowed in a slot beside single actions | yes |
| A6 | Context slot (Stand up and the like) automatic | yes |
| A7 | Editing in a fight costs nothing | free |
| A8 | Outside fights too (exploring: search, sneak, camp, a spell out of a fight) | later; fights first |
