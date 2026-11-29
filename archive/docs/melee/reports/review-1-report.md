# Combat review, step 1: mortal wounds and the dying clock (2026-11-29)

The first step of `archive/docs/melee/combat-enhancement.md`'s order of work, in the form Part III left it. It is one change that makes
blows deadlier (A3: one per step). All of it is PROVISIONAL and listed in `CONFIG.provisional`.

## What changed

| Review item | Part III verdict | Built |
|---|---|---|
| §1 severity 4-5 | modified: *destroyed* only from bodies bigger than a man | `wounds.severity` [1, 4, 7, 12, 20]. Mortal (4): down at once, no shock check, dying. Destroyed (5): only when the striker's size > `wounds.destroy.size` (1). It kills at the torso and head (`places.*.dead`), and on a limb the limb is lost (`wound.lost`) and the body goes down dying. A mortal head wound kills (`places.head.dead: 4`). A man's blow tops out at mortal, the vital step included. The boxes count a wound as at most 3. |
| §10 dying clock | held, narrowed to mortal wounds | `wounds.mortal`: the body dies after 2 + ⌊CON/4⌋ beats unless the mortal wound is mended below 4 first (a Bandage's Medicine roll, a healing spell). After the fight, the best Medicine on its side still standing tends it once (no bandage needed). Fail, or no one standing, and it dies. Hero mode: a hero is never killed. The map shows ✝n over the body, and the timeline and status text show "dying n". The AI bandages a dying friend first, when no foe is in reach of it. |
| §20 paralysis | held (needed with §1) | A paralyzed (helpless) body lets a point through at any margin. The point still meets the armor's P mitigation, and the armor still counts toward a vital wound. A pin still gives up both. |
| §8 giant fists | keep (a data slip) | `unarmed.minSize: 1`. Without Heavy Hands, a punch or kick only winds when it comes from a body of size 1 or less. |

The AI's blow value now adds a mortal wound's worth (`30 ×` the chance of severity ≥ 4 that doesn't kill outright).
The odds breakdown names the severities "mortal" and "destroyed".

Not done in this step, though the order of work pairs them with it:
- §18 (the quiet phase): it is a new mode with its own UI.
- §20's second half (every blow on a held body is a fresh CON roll to break the hold).

## Single blows (`sim/probe-blows.js`, undefended, before → after)

| Blow | Target | Down before | After |
|---|---|---|---|
| Hill giant's club, swing (29 B) | plate, level 1 / 10 | 0.45 / 0.36 | **1.00 mortal / 1.00 mortal** |
| Hill giant's power swing (37 B) | unarmored / plate | 0.54 / 0.45 | 1.00 destroyed / 1.00 mortal |
| Hill giant's punch (12 B) | unarmored / plate | no wound | severity 2 / severity 1 |
| Rapier thrust (6 P) | unarmored | 0.54 | 0.56 (mortal 6% = the vital share) |
| Two-handed swing (14 S) | unarmored | 0.54 | **1.00 mortal** |
| Two-handed swing (14 S) | padded / mail | 0.45 / 0 | 0.45 / 0 |

Both tests now pass: a plate knight hit once by the giant is out every time, and a bare stab is mortal on a vital
wound. The cost Part III named is real: a two-hander's swing is mortal on anyone unarmored.

## Fights

Seed 4242, party of 3, base = `c6bae5ac`.

| Measure | Target | Before | After |
|---|---|---|---|
| `tools/tiers.js --n 24` M: ogre, cave troll, hill giant, fire giant | giants' M rises | 1.22, 1.89, 2.58, 3.08 | 1.38, 2.00, 2.53, 3.30 |
| duelist against two-hander (`sim/styles.js --n 10`), open / close | a setting where the duelist wins | 23% / 3% | 21% / 9% |
| … unarmored duelist against two-hander in heavy armor | | 30% / 20% | 80% / 80% |
| … unarmored duelist against unarmored two-hander | | 40% / 0% | 0% / 0% |
| temple court: cleared of 30, heroes down / dead a fight | deaths not much up (A3) | 18; 0.29 / 0.03 | 18; 0.44 / 0.08 |
| ember hall: cleared of 30, down / dead a fight | | 20; 0.10 / 0.02 | 23; 0.14 / 0.02 |

What this says:

1. **The tiers didn't move beyond noise** (n 24 gives about ±10 points a cell). I think the tool is the wrong
   measure for §1. It scores the fight, and a hero downed by the club was already out of it. The mortal band mostly
   changes what happens after the blow (dying instead of saveable). The direct effect is in the single-blow table. I
   am not sure of this reading; a tiers run that counts heroes *dead* rather than fights *lost* would settle it.
2. **The duelist keeps a setting.** Unarmored against an armored two-hander, the duelist now wins 80%. The duelist
   against an unarmored two-hander dropped to 0. That is the risk Part III named. The rule says the mortal band's
   threshold rises if the duelist loses every setting, which hasn't happened, so I left 12.
3. **The court got deadlier: 0.03 → 0.08 heroes dead a fight.** Most of the rise is "bled out" (died of the mortal
   wound). The scalewards' two-handed beak went from 0% to 4% of blows landed and to 43% of heroes downed. That looks
   like the AI's new mortal value pulling them to their heaviest blow. I haven't checked how much of the rise is the
   rule and how much the AI weight; `sim/crawl.js temple_court` with the AI term set to 0 would tell. The hall is
   flat.

## Not checked

- `tests/ui-node.test.js` doesn't finish in this container, before or after the change: the base commit times out
  at 15 minutes too. The other 35 test files pass (361 tests). The new labels (✝n on the map, "dying n" on the
  timeline) are therefore unseen even in the fake DOM, and I didn't take a screenshot.
- The valley crawl: `orc_valley` is no longer a place name.
- A lost limb: the mark goes when the wound mends below 5. A limb that stays lost would be a lasting injury, which
  Part III withdrew (§22, the step-E ruling). It is the user's call.
