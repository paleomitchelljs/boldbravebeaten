# Combat enhancement: an adversarial review

Written 2026-11-29 against the rules as they stand at commit `8ee42698`. The brief: judge the melee system on its
mechanics alone, not on its history. Ask what would make it more fun and more strategic. Keep the two fixed goals:
injuries that are true to life, and balance that comes from encounter design rather than from rules that flatten
reality. HEMA sets the realism bar, with historical and archaeological data added where they exist. Two hard tests
apply throughout:

1. **An unmitigated stab kills anyone, at any level.**
2. **A giant destroys an armored melee fighter.**

Every number quoted as "now" comes from running the live rules (`Combat.computeHit`, `Combat.defenseOdds`,
`Character.attackOptions`) on `sim/lib.js` archetypes and `data/monsters.yaml` creatures. The probe scripts are at the
end. They show single-blow expectations only, not whole fights, so none of this has been simmed as a fight. Where I
am guessing, I say so.

---

## 0. Verdict in one page

The engine's foundations are good and worth keeping:

- one opposed roll per blow, whose margin decides what happens;
- weapons from physics;
- punch against armor resist;
- named wounds instead of HP;
- down before dead;
- a tick clock with lead and recovery.

The point/beak/blunt-against-armor triangle comes out close to the historical picture. A one-handed cut does nothing
to mail. A beak goes through plate. A half-sword thrust beats a full-length one against plate.

The weaknesses are not in the numbers. They are in what the system cannot express. Five structural problems matter
most. Each breaks a design goal or removes a decision:

| # | Problem | Goal it breaks |
|---|---|---|
| 1 | **Wound severity caps at 3**, so a rapier stab and a giant's club leave the same wound | Giants don't destroy; injury realism at the top end |
| 2 | **Defence is a perfect-information reaction.** The defender sees the incoming blow and picks the best answer. There are no guards and no initiative, and attack and defence never happen in the same motion | Strategy: the core exchange has almost no decisions |
| 3 | **Skill gaps saturate.** d10 against d10 with linear skill: a level-10 fencer dodges a level-1 99% of the time | "High-level characters still die to a stab": they never get stabbed |
| 4 | **Plate's costs are in the wrong place.** It slows arm actions, drains stamina while standing still, and makes dodging hopeless. History puts the cost in walking, running and breathing | Realism; it also removes a tactical lever ("make the knight walk") |
| 5 | **No morale and no yielding.** Every fight ends at the last body | Realism (most historical fights end when one side breaks); fun (slog); it cuts combat off from the talking setting |

Part III argues the case against all of it and revises the recommendations; read its "What survives" table
before acting on any single finding. Below are 16 findings on melee (Part I) and ten on the systems that meet it (Part II: XP, stealth into combat,
missiles and cover, magic's holds, healing, objectives, stamina, the AI, progression), each with the evidence, why it matters, and a concrete proposal. The "Order of work" section near the end gives an
order of work and says what to sim for each step.

---

## 1. Wound severity tops out at 3, so the top end is flat

**Now.** The severity bands are 1/4/7 points past armor (`rules.yaml wounds.severity`), and anything at 7 or more is
severity 3. A body holds 6 boxes. A severity-3 wound anywhere but the head calls for a shock check: d10 + CON against
11. From the probes, as undefended blows landing on the torso-weighted spread of locations:

| Blow | Target | Severity | P(down) |
|---|---|---|---|
| Rapier thrust (6 P) | unarmored | 3 (100%) | 0.54 |
| Longsword swing (6 S) | unarmored | 3 | 0.54 |
| Hill giant's club, swing (29 B) | full plate, level 1 | 3 | 0.45 |
| Hill giant's club, power swing (37 B) | full plate, level 10 | 3 | **0.36** |

A 5 kg log swung by a STR-28 creature does the same wound as a 1.1 kg rapier point. The armored, high-CON knight
stays on their feet more often against the giant than an unarmored duelist does against a rapier. That is the reverse
of what the user wants. Killing outright is also impossible: a blow can only down a body, and only a later wound or
bleeding kills it.

**Why it matters.**

- **Realism.** Real wounds range from "a cut, keep fighting" to "the skull is opened". Towton is the clearest
  archaeological case: 27 of the 28 skulls Novak studied show perimortem trauma, at an average of about four wounds a
  skull, and some men took 8 to 13 blows to the head ([Novak in *Blood Red Rose*][towton-jstor];
  [summary][towton-mhn]). Many of those wounds were instantly fatal blunt and edged trauma that no "shock check"
  models. Visby shows single blows severing both lower legs ([Medievalists][visby-med]).
- **Fun.** A giant's blow should be an event that changes the fight. Today it is the same as being stabbed.

**Proposal: open the top of the scale.** Add two bands above severity 3. Do this as data: a longer
`wounds.severity` list and a `wounds.places` entry per band.

| Severity | Points (× size) | Name | Effect |
|---|---|---|---|
| 1-3 | 1 / 4 / 7 | as now | as now |
| **4** | **12** | **Mortal** | Down at once (no shock check), and *dying*: the wound bleeds `mortal.bleed`, and the body dies after `mortal.beats` beats unless the bleeding is stopped and a Medicine check passes. A mortal head wound is dead. |
| **5** | **20** | **Destroyed** | Dead. A crushed skull or chest, a severed trunk, a limb taken off (on a limb: the limb is gone and the body goes down mortal). |

Severity stops being "how many boxes". Make boxes count severity 1-3 only. Severity 4 and 5 skip the box arithmetic:
they *are* the outcome.

**What it does to the two tests:**

- *Giant against plate.* 29 blunt less plate's 3 B leaves 26 past the armor. That is severity 4 at the torso and 5 at
  the head. The 37-point power swing is severity 5 on the torso. **One landed blow kills or mortally wounds a plate
  fighter, at any level.** Today it is 36-45% down. The knight's answers become blocking (and the shield breaks:
  `shieldCrush`), getting out of reach, or not being there. That is the intended hard counter.
- *An unmitigated stab.* A bare-body thrust of 6-8 P stays at severity 3, or 4 with the vital step. A spear, a heavy
  thrust, or a vital blow reaching 12 or more becomes Mortal. Level and CON never stop a mortal wound. That is the "an
  unmitigated stab kills a high-level character" rule, made explicit and level-proof.
- *Big bodies.* The bands are × size, so a giant itself is not one-shot by a man's spear (12 × 2.5 = 30 points for
  Mortal). That keeps giants as fights rather than coin-flips, and the asymmetry comes from mass, not from a special
  rule.

Keep the vital step. A vital wound is still a step more severe, so a vital severity-3 thrust becomes severity 4:
heart, liver and big vessels kill. Vegetius (I.12) says the point "though it penetrates but two inches, is generally
fatal", but the dying takes time. §2 uses that.

---

## 2. The thrust dominates the cut against the unarmored

**Now.**

| Option | Ticks | Lead | Unarmored result |
|---|---|---|---|
| Rapier thrust | 3 | 0 | severity 3, every time |
| Longsword thrust | 6 | 0 | severity 3, every time |
| Longsword cut | 10 | 0.3 | severity 3, every time |

Against unarmored targets the thrust is about twice as fast, has no lead, and leaves the same wound. Against armor it
is no worse than the cut either: a cut does almost nothing to armor (§6). Nothing makes a fencer prefer a cut to a
thrust. That removes the most interesting choice in historical swordsmanship.

**Real life.** Both statements below are historically true at the same time:

- Thrusts kill more surely. The surgical and military literature agrees with Vegetius.
- Cuts *stop* sooner. A cut to the forearm, hand or thigh disables the limb at once: the fingers open, the leg
  buckles. A deep thrust to the body often leaves the man able to fight for seconds, because collapse from blood loss
  takes time unless the brain or spine is hit. That is why the afterblow (*Nachschlag*) and the double hit run through
  the treatises and through modern competition: a fencer who lands a thrust can still be killed by the man he
  skewered. HEMA scoring data reflects this. Rulesets with an afterblow log about twice as many exchanges where both
  fighters score as rulesets without one ([Scorecard analysis][hema-dbl]; [TOTA][tota]).

**Proposal: give the two wound kinds different jobs, *stop* and *kill*.** Cuts stop now; points kill later.

- **Cuts incapacitate at once.** A cut wound to an arm or leg takes effect one severity sooner:
  - the hand drops what it holds at severity 2, not 3;
  - the leg gives way at severity 2;
  - the shock check for a cut wound is 1 harder.

  This is a `kinds` override in `wounds.places`, so it stays data.
- **Points kill late.** A point wound adds `bleed + 1` (the depth and the internal organs). A point wound's shock check
  is 2 *easier*, unless it is vital or to the head. The stabbed body keeps fighting and bleeds out.
- **Afterblow.** A fighter wounded by a blow that does not down them, while their own committed action is in its lead,
  completes that action. That already happens today. Make it visible ("committed: will strike back") so the player
  can read it.

  Add an *afterblow reaction*: a fighter struck by a point that did not down them may answer at once with a thrust or
  cut, ticks on their clock, if they can still react. The striker can defend it only if their own blow left them in
  measure and their clock allows. The AI and the player get the odds.

The resulting choice is real:

- the quick thrust kills, but you may die with your opponent;
- the cut to the hands ends the fight safely but rarely kills;
- the cut to an armored opponent is pointless.

That is the Liechtenauer and Fiore argument, playable. It also gives the unarmored duelist and the swordsman a
setting where each is better.

Also give the thrust a small lead (`thrust.lead: 0.15`). A lunge commits the body. Zero lead makes the thrust
uncounterable in tempo.

---

## 3. Defence is a perfect-information reaction, with no guards, initiative or single-time actions

**Now.** The attacker picks a blow. The blow resolves at the end of its lead. The defender, who sees the blow's kind,
motion and force, picks block, parry or dodge with the odds shown, or nothing. The only exception is the Feint feat
(`feint`), which makes defenders choose blind.

The core exchange therefore has one meaningful decision: the attacker picks the blow, and the defender's answer is
nearly forced (take the best odds).

**Why it hurts.**

- **Strategy.** There is no prediction, bluff or commitment in melee. The interesting choices are positional (reach,
  flanking, opportunity strikes), which is good but not enough. Combat is one of the game's "three settings of equal
  standing", but its central loop is thinner than parley's.
- **Realism.** Everything in HEMA is organised around what is visible before the blow:
  - **Guards** (*Leger*, *poste*): *Vom Tag*, *Ochs*, *Pflug*, *Alber*; Fiore's *posta di donna*, *dente di
    zenghiaro*, *porta di ferro*.
  - **Initiative**: *Vor* and *Nach*, and acting *Indes*, "in the instant".
  - **Single-time counters** (*stesso tempo*; the master-cuts *Zornhau*, *Krumphau*, *Zwerchhau*, *Schielhau*,
    *Scheitelhau*). These defend and strike in one motion. They exist because parry-then-riposte (two tempi) loses to
    a good attacker.

  The system has only the two-tempo model: parry, then riposte.

**Proposal: guards, initiative and master strokes.** This is the largest change in this document and the one I would
do first after §1. It turns the feat trees into real fencing content.

### 3a. Guards: a visible stance

Every melee fighter holds a guard. It is shown on the map, and the AI sees it, because it is plain to see. A guard is a
data entry (`data/guards.yaml`) with these fields:

- `quick`: motions that cost less lead and fewer ticks from this guard. *High* (Vom Tag) favours a descending cut.
  *Point-forward* (Pflug, Ochs) favours the thrust.
- `covers`: locations whose aim cost rises (+2) against this guard. *Point-forward* covers the torso and head on the
  line. *Low* covers the legs. A shield guard covers torso and arms.
- `defends`: which defence is cheaper (−ticks, +1 roll). *Point-forward*: parry. *Low*: the void (dodge), and it baits
  the attack.
- `open`: what it gives away (−1 to defend that location or motion).
- `breaks`: which guards it counters. A blow from guard X against guard Y gets +1 to the contest. This is the
  *Brechen* tables: "the Crooked cut breaks the Ox".
- `weapons`: which weapons can take it. A spear has its own guards, a shield-and-sword pair its own, a two-hander its
  own.

Changing guard costs 2-3 ticks and can be done in the recovery of another action at a small surcharge. A blow begins
from the attacker's current guard and ends in the guard its motion ends in. That gives a natural chain: a high cut
ends low.

This brings in, for little code:

- **Reading.** "He's in *Ochs*, so the thrust is coming; I'll take *Alber* and wait."
- **Bluff.** Holding *Alber* to invite an attack (Liechtenauer: *Alber* is the guard you lure from).
- **A use for WIS and Anticipation in melee** beyond Read Intent. Anticipation lets you see the guard change in time.
  This replaces the double-dip described in §4.
- **Monsters with guards.** A giant has one: club raised (high) or low sweep. That is the telegraph the player reads
  in §8.

### 3b. Initiative (Vor): who is driving

Between two engaged fighters, at most one holds the *Vor*.

- **Gaining it.** You land a blow, force a defence that fails, or defend with a margin of 3 or more (the opponent
  over-committed).
- **Holding it.** The holder's next action against that opponent costs −2 ticks, and the opponent's defences against
  it cost +1 tick. Pressure compounds, as it does in a real bout.
- **Losing it.** You are defended with a margin of 3 or more, you step out of measure, or a beat passes with no
  action between you.

This replaces part of today's `rebound` (the blocked attacker's clock penalty) with something symmetric and readable.
It makes tempo a resource the player manages. Today tempo is a by-product.

### 3c. Master strokes: defend and strike in one time

These are feats (Light Weapons and Heavy Weapons trees). Each is a *reaction* that answers an incoming blow with a
blow of your own, resolved as one contest:

| Stroke | Answers | On a win | On a loss |
|---|---|---|---|
| **Zornhau-ort** (wrath cut to point) | a descending cut | win by 1-2: deflected, as a parry; win by 3+: your point lands at the margin above 3 | you take the blow |
| **Krumphau** (crooked cut) | a thrust or cut aimed at the arms; *breaks* the point-forward guard | wins strike the hands (arms location; cut, so §2 makes it a stop) | |
| **Zwerchhau** (cross cut) | a high cut | strike the head while your hilt covers yours | |
| **Duplieren / winding** | from a bind (a parry that held) | take the *Vor* and strike again at −2 ticks | |
| **Fiore's *colpo di villano* answer** | a heavy untrained swing | void and strike | |

On a tie both land: the double hit. This is where the user's "lethal and fast" goal pays off. A single-time counter is
the most dangerous thing in the game, for both sides.

Costs:

- The ticks are those of the blow, not a parry plus a riposte.
- The odds are one opposed roll: attacker's strike against defender's strike, each with their skill.
- The AI weighs it with the same `foresee` it uses now.

This gives the "feat-heavy" philosophy real content outside magic. Today the light-weapons tree is mostly "−X ticks".

### 3d. Keep the reactive defence, but blind to the blow's choices

Defence stays a reaction, but the defender sees what a real fencer sees: the guard the blow starts from and its line,
not its exact motion or aim. Today's `feint` feat becomes the general rule. The feat is then reworked as a real feint:
a blow that changes line in its lead, so the defender's choice is spent on the wrong line. The 'ask' prompts keep the
odds, as against the expected blow from that guard.

---

## 4. Skill gaps saturate, so high levels become untouchable

**Now.** Dodge and parry are opposed rolls: d10 + agility + `skillEdge`, against d10 + (STR + SPD)/4 + motion.
`skillEdge` is the defender's skill in the defence less the attacker's Melee, at share 1. The dodge skill is
*Evasion + Anticipation*, summed. From the probes:

| Attacker → defender | Dodge | Parry |
|---|---|---|
| level-1 duelist → level-10 duelist | **0.99** | 0.94-0.97 |
| level-10 duelist → level-1 duelist | 0.28 | 0.21-0.36 |
| level-1 sellsword → level-1 duelist | 0.72 | |

Against a difference of 7 or more on d10 − d10, the defence is a formality. A level-10 fencer can only be hurt by
overreach (more than 10 ticks of reactions stacked up), surprise or magic. That makes rule 1 true in letter but empty
in play. The stab kills, but it never lands.

**Real life.** Skill gaps are large. A master beats a novice almost every time in a bout. But "almost every time"
means 80-90% an exchange, not 99%, and the novice's hits come from three things:

- **aggression and timing**: a novice's double hit;
- **numbers**: defending two people is far worse than defending one, and gets worse with each blow;
- **fatigue.**

The `overreach` cliff (no reaction at all beyond 10 ticks ahead) gives the numbers effect as a step function. Below
it, defending a second blow costs nothing extra.

**Proposal.**

1. **Diminishing skill edge.** Replace the linear share with the curve already used for `leverage`:
   `edge = round(K · x / (1 + |x| / S))`, with K ≈ 1 and S ≈ 4, where x is the skill difference. A difference of 7
   gives about +4.5, not +7, so the level-10 fencer dodges the level-1 about 85-90% of the time. Skill still dominates
   duels. A crowd of mooks can still kill a hero. Data: `skills.defense.curve`.
2. **One skill per defence.** Dodge uses Evasion. Anticipation moves to reading guards and feints (§3a, §3d). Today a
   duelist who raises both adds them into a single roll, which is the double-dip that produces the 0.99.
3. **Defensive load, as a slope.** Each defence made since your last action costs −1 on the next, cumulatively,
   reset when you act. Two attackers alternating blows wear down any single defender within a few exchanges. That is
   the historical result (Silver, Fiore and every treatise warn against fighting several at once). Keep the overreach
   cliff as the hard limit.
4. **The lucky hit.** On a natural 10 against a natural 1, the blow lands whatever the bonuses, at margin 1. It is a
   1% event, but it keeps the threat honest at all levels. It is cheap to put in the preview odds.

Prediction, not simmed: hero survival in `sim/swarm.js` falls at N = 3-4 instead of the hero walking through, and
mirror duels stay skill-decided. Run `sim/duels.js` and `sim/swarm.js` before and after.

---

## 5. Plate's costs are on the arms, at rest and on the dodge; history puts them on the legs and the lungs

**Now** (level-1 knight in plate):

- every action +1.5 ticks: a thrust is 7, a swing 12;
- +2 stamina an action, less Plate Endurance;
- regeneration of **−1 a beat while standing still**, and 0 at level 10;
- the dodge pays the armor's SPD and DEX penalty twice, so dodge odds are 0.00-0.03;
- standing up costs 15 ticks and 15 stamina.

**Real life.** Askew, Formenti and Minetti measured Royal Armouries interpreters in replica late-15th-century harness
([Proc. R. Soc. B 279: 640-644][askew]). Walking cost 2.1-2.3 times the energy of walking unloaded, and running 1.9
times. The extra came from carrying the mass, swinging armored limbs, and **impaired breathing** under the
breastplate. Arm and sword motions were not the issue. Well-fitted harness allows near-full range of motion. Period
demonstrations and armored-combat treatises show plate fighters vaulting, wrestling, and voiding blows with footwork
(Fiore's armored plays; the Codex Wallerstein *Harnischfechten*).

The real cost of plate is endurance when moving, and heat. It is not slower hands, and it is not a body that drains at
rest.

**Proposal: move plate's costs to where they belong.**

- **Ticks.** Arm actions in plate take +0.5 ticks, not +1.5 (keep a little for the joints). Movement keeps the full
  penalty. Standing up keeps the full penalty.
- **Stamina.** Armor's stamina cost applies to **moves** (× armor factor per stretch: plate ×2, mail ×1.5) and to
  heavy actions (two-handed, power, grappling), not to every thrust.
- **Regeneration.** Armor's regen penalty applies only in a beat where the wearer moved or made a heavy action
  ("breathing hard"). A beat spent holding a guard, waiting or making light actions regenerates in full. Data: split
  `armor.yaml regen` into `regenMoving` and `regenStill`.
- **Dodge.** Pay the armor penalty once, not twice (`defense.dodgeArmor: 0`, since agility already carries it). Make
  each dodge's stamina scale with the armor (the void is a footwork movement): plate ×2.5. Dodging in plate becomes
  possible but ruinous to keep up.

**What it does.**

- The armored fighter who **holds** a doorway is nearly unbreakable. The one who **chases** an unarmored skirmisher
  across a courtyard is spent in a few beats.
- Encounter design gets a lever it doesn't have now: open ground and mobile foes against armor; choke points with
  armor.
- Plate becomes the "king in melee" the philosophy names, while still having a setting where it loses. That is
  differentiation, not parity.
- It does **not** weaken test 2. A giant's club cannot be parried (leverage −2 and 70% carry-through), it breaks
  shields, and under §1 it kills on a hit. A plate fighter's dodge is now possible but costly, which is the right
  answer: a knight who survives a giant does it by footwork and fatigue, not by armor.

---

## 6. Plate penetration: swords go through when they shouldn't, and the gaps don't exist

**Now.**

- A level-1 longsword thrust, undefended, goes through steel plate **10% of the time**.
- A half-sword thrust does so 50% of the time.
- A greatsword's thrust does so 50% of the time.
- All of this is punch against resist with a margin bonus; full plate has no gaps.
- Contest `shift` (margin 6 or more finds the worst-guarded place nearby) does nothing against full uniform armor:
  every place is equally guarded.
- A rapier goes through iron mail 50% of the time.

**Real life.** Alan Williams's metallurgical tests (*The Knight and the Blast Furnace*) are the standard source.
Secondary readings give these figures:

- about 110 J or more to penetrate 2 mm-class plate, before the padding and the body behind it;
- about 120 J for an arrow to defeat good mail over a padded jack;
- about 60-130 J of energy behind a hand-held sword or axe blow.

Quality varies the protection by a factor of two or more ([summary][williams-pf]; [Bret Devereaux][acoup];
[Wratislavia][wrat]). These are secondhand readings, and the sources disagree on what they include, so I would not
tune to the joule. The direction is unambiguous: a man's sword thrust does not go through a breastplate.

The armored fencing treatises agree. They never thrust at the plate. They thrust at the gaps (armpit, groin, inside
of the elbow, palm, the visor slit, the back of the knee) from the half-sword, and above all after a throw or a hold.

**Proposal: gaps instead of a small chance of punching through.**

- Raise plate's `pierce.resist` so that only a beak or spike on a two-handed or power blow, a lance, or a heavy
  crossbow or bodkin at short range can punch through. A sword never can. Data only.
- Give every armor piece a **gap share** (`armor.yaml gaps: {torso: 0.1, arms: 0.15, legs: 0.1, head: 0.05}`): the
  part of the location it leaves to a point. Mail gets none (it covers but can be burst). Padded and leather get none
  (they are through-able anyway).
- Add an aim option, **the gap** (point only), with these costs:
  - against a defender who can still react: `guarded` 4;
  - from the half-sword: 2;
  - against a held, pinned, prone or collapsed body: 0.

  On success the point goes in past the armor as if bare. On a margin miss it skids off as now.
- Contest `shift` at margin 6 or more finds a gap rather than a worse-armored neighbour.

The armored game then becomes what it was: **close, grapple, throw, dagger in the gap.** The rondel, the half-sword,
Coup de Grâce and the grappling tree all become central to the armored setting, rather than footnotes. This is the
most HEMA-true single change here, and the one I am most confident of.

---

## 7. Armored grappling is priced out

**Now.**

| Grapple step | Stamina |
|---|---|
| Clinch | 9 |
| Grapple | 15 |
| Pin | 15 |
| Throw | 15 |
| Holding upkeep, each beat | 6 |

A knight's pool is about 35, with negative regeneration. One clinch-hold-throw sequence costs 39: more than the whole
pool, so the knight collapses. Plate's `handles` (+2 to grab) makes the knight easier to grapple, but they can't
afford to grapple back.

**Real life.** In armor, wrestling was *the* method: Ringen im Harnisch, Fiore's *abrazare* in armor, the
Gladiatoria and Wallerstein plays. Throws ended fights because standing up in harness was slow and a man on the
ground was open to the dagger.

**Proposal.**

- Halve the grappling stamina, or scale it by (opponent's STR ÷ own STR). Wrestling a weaker man is cheap.
- With §5, armor's regen penalty applies in a grappling beat (it is heavy exertion). Grappling stays tiring, but it is
  affordable once.
- Give the **throw against a plate wearer** its payoff through the existing chain: prone, then 15 ticks to stand,
  then the gap (§6) costs 0. The dagger finish is already there (`coup_de_grace`).
- Let the **armored wrestler** use plate's `handles` too: grabbing a harness by the limbs is easy for either side.

---

## 8. Giants: right mass, wrong tempo; a fist that cannot hurt; no way under the swing

**Now** (hill giant: STR 28, size 2.5, giant club):

- swing 11 ticks, the same as a man's longsword;
- reach 3;
- 29 blunt;
- its **punch is 12 blunt and wounds nothing**, because `unarmed.attrFeat: heavy_hands` makes every punch without
  the feat winding only;
- it hurls boulders;
- odds against a level-10 knight: block 0.64, parry 0.15, dodge 0.
- odds against a level-10 duelist: dodge 0.79.

So the giant hits as often and as fast as a man, a fist from a STR-28 body is harmless, and §1's cap makes the hit
merely average.

**Proposal.**

- **Size slows the tempo and lengthens the telegraph.** Ticks × √size and lead + 0.1 × (size − 1), so a giant's swing
  is about 17 ticks with a 45% lead. Long limbs move with a longer period. The guard (§3a) shows the swing coming.
  That gives the unarmored fighter a window to step inside or out. **This is the fun part: a giant fight becomes
  reading the wind-up.**
- **Under the swing.** The giant's club is cramped inside its reach `min` of 2 (`closeRule: blunt`, half force). A
  fighter who gets adjacent is fighting a much weaker blow. Stomps and grabs (it has `grip`) remain at range 1, so
  "inside" is dangerous but different. That creates the setting where the agile spear or dagger fighter matters, and
  the plate knight, slow to close and unable to void, doesn't.
- **Big fists break bones.** The winding-only rule should apply only to bodies of size ≤ 1 without Heavy Hands. For a
  size above 1, natural blows wound as blunt. Data: `unarmed.minSize: 1`.
- **Knockdown by mass.** Every landed blow from a body of size ≥ 2 makes the target check footing at +2 × (size
  ratio − 1). Plate's footing bonus (+2) helps, but a 2.5:1 mass ratio wins.
- **Location by height.** A giant's blows land on the head and torso far more, and the legs far less (see §11).

With §1 and §5, a plate fighter facing a giant blocks once (the shield breaks), then must void at ruinous cost or be
hit, and a hit kills. An agile party fights it by reading the swing, getting under it, and spearing the legs. Hard
counter, both ways.

---

## 9. No morale: every fight ends at the last body

**Now.** Fights end when one side is down, has fled out of reach, or has escaped. `frightened`, `demoralize` and
`rally` exist as feats and conditions, but nothing makes an ordinary foe give up.

**Real life.** Most pre-modern fighting ended when one side broke. Most deaths came in the rout, or among the wounded
left behind (Towton's grave is a rout: most of the dead were struck from behind and on the head, many repeatedly).
Single fighters yielded: duels were often fought to the first wound, and men in armor surrendered for ransom.

**Why it matters for this game in particular.**

- *Talking is one of three settings.* A yield in a fight is a parley mid-combat. The talking setting reaches into
  combat, which the philosophy asks for.
- *Fun.* It cuts the "mop-up" phase, where the outcome is known but every goblin has to be killed.
- *Strategy.* Targets other than "the biggest threat": kill the leader, drop the first one fast, show them the giant's
  corpse.
- *Realism.* It brings the outcome distribution closer to history.

**Proposal: resolve, as a check at events, not a meter.**

- Each foe has a **resolve**: WIL + its trait (`morale` in monsters.yaml; undead and constructs never; beasts low but
  fleeing; elite soldiers high).
- It is checked (d10 + resolve against a TN) when:
  - it takes a wound of severity 2 or more;
  - an ally beside it goes down;
  - its leader goes down;
  - it is outnumbered 2:1 among those in reach;
  - something with `dread` appears.
- Results: **steady**; **wavering** (defends only, steps back); **breaks** (flees, and the AI's existing "getting
  away" logic runs); **yields** (drops its weapon and asks for terms if the party can be talked to: faction standing
  and disposition decide).
- A yielded foe becomes a parley (`src/game/parley.js`) with a fixed agenda: spare, rob, take prisoner, ransom.
  Killing a yielded foe costs standing with their faction and any lawful one. That is a moral and economic choice for
  the player.
- The heroes are **not** subject to it. Players control their own heroes' nerve. Fear spells still work.
- Intimidation, Leadership and Demoralize become levers in the fight. Rally restores wavering allies.

This goes beyond melee mechanics, but I'd put it in the top three for fun.

---

## 10. The down state is binary, and dying has no clock

**Now.** A body is up or down. Down plus any new wound means dead (unless hero). After the fight, a down body that is
still bleeding rolls d10 + CON against 10 + bleeding unless bound.

That is serviceable, but the most dramatic moment in a lethal-wounds system (the friend on the ground, bleeding out,
with someone to choose between fighting on and kneeling beside them) happens only after the fight.

**Proposal, with §1.** A **dying** body (a mortal wound, or down and bleeding 3 or more) has `dying.beats` beats (by
CON, about 3-5). Within them it can be:

- bound: a Bandage action at full price in the fight, the *Field Dressing* feat cheaper;
- cauterised;
- called back.

Otherwise it dies **during** the fight. Show the countdown on the map. This makes Medicine, bandages and the healer's
position a combat decision, and it is honest about thrust wounds: the stabbed die a little later, and that is time to
save them.

---

## 11. Hit locations ignore what the defender holds and who is striking

**Now.** Head 8%, torso 40%, arms 23%, legs 29%, whatever happens. A shield changes only the block odds against aimed
blows at torso and arms (+1). The size of the attacker and of the defender does not matter.

**Real life.**

- **Visby** (1361): most injuries were to the lower body, especially the lower legs. The excavators read this as the
  shields covering the upper body, so blows went low ([Medievalists][visby-med]).
- **Towton** (1461): overwhelmingly head trauma. Part of that is a rout with helmets lost or removed, and part is
  that skulls survive best, so it is a biased sample.

Both say the same: where blows land depends on what is covered.

**Proposal: location shares conditional on cover and height.** Do it as data: `locations.shareMods` by condition,
applied to unaimed blows before the d100.

- A **shield** in use moves 60% of the torso and arm share to the head and legs: the Visby pattern.
- A defender in **point-forward guards** (§3a) moves arm share to the hands (arms).
- **Height difference** (size ratio): a taller attacker moves leg share to the head and torso; a shorter one (a
  goblin, a wolf, a rat) moves head and torso share to the legs. A wolf bites legs. A giant crushes heads.
- **Prone** targets: the head and torso share up.

This makes greaves and helmets matter in different encounters (shield walls; goblins; giants), and it is cheap.

---

## 12. Sweeping cuts and Whirlwind are the least realistic piece of melee

**Now.**

- The `sweep` setting (on for everyone) carries a swing that drops or misses its target into another foe at 50-75%
  force.
- Cleave does the same as a feat.
- Whirlwind strikes every foe in reach at 75%.

**Real life.** A blade that kills a man is stopped or slowed by him. A miss leaves the blade at the end of its arc,
out of line. Cutting through one man into another is not something the treatises describe for single combat. The
closest real thing is a long weapon's sweep keeping a crowd *back* (the *moulinet*; a pollaxe or a staff wielded
against several).

**Position.** Drop Whirlwind. Drop the general sweep. Keep a narrow **Cleave**: a two-handed swing that *misses* a
dodging foe can continue into an adjacent foe on the same arc, at full contest but half force. Replace Whirlwind's
fantasy with a **Fend** stance for long two-handed weapons: while held, any foe entering your reach takes an
opportunity strike, and each foe already in reach defends at −1. The pollaxe and staff become crowd tools without
cutting through bodies.

I hold this position, but it is the user's design call: cleaving through mobs is classic fun, and it can live in
magic (an enchanted blade) rather than in base physics.

---

## 13. Fatigue weakens the blow; in reality it slows the hands

**Now.** `vigor` multiplies a blow's damage by 1.25 at full stamina down to 0.75 at none, on top of `fatigueSteps`
(+20-40% ticks below half stamina).

**Real life.** A tired fighter's blows still cut. A sharp edge doesn't care. What goes is speed, accuracy and the
ability to defend.

**Proposal.** Drop `vigor` on damage (or narrow it to 0.9-1.1, for heavy blunt blows only, where muscle does matter).
Put fatigue into:

- the ticks (as now);
- the contest: −1 below half stamina, −2 below a quarter, on both attack and defence.

Fatigue then makes you lose the exchange, not deal less damage when you win it. That matches the treatises' advice:
finish fast.

---

## 14. Skill does nothing to a blow nobody defends

**Now.** An undefended blow's margin is d10 + (STR + SPD)/4 + motion − passive. That margin decides vital wounds,
penetration and found gaps, and there is no Melee term in it. A master's thrust at a pinned or sleeping foe is no
more precise than a novice's.

**Proposal.** Add `round(Melee / 2)` (Ranged for shots) to the attacker's side of an undefended contest. The skilled
then find vitals and gaps on the helpless, and the unskilled don't. This also makes the "set up the kill" chain from
§6 and §7 a skill-gated payoff.

---

## 15. Smaller points, worth noting

- **Power blows are harder to defend** (+2 on the contest). Real big wind-ups are *easier* to see and harder to stop
  once seen. Better: power blows get +1 lead (the telegraph), and keep their force advantage against parry and
  shield, not a contest bonus. With §3a guards the telegraph is readable.
- **Dodging missiles is banned.** At range, a visible single archer can be watched and a shot sidestepped. Volleys
  can't. Allow dodging a shot from a seen shooter at range 6 or more at −3, and never in plate.
- **Parry odds by weight class.** Leverage (the log-ratio curve) is good physics. Note that with §3c's master strokes,
  the parry becomes the safe, inferior choice, which is what Liechtenauer says it is.
- **The beat of 14 ticks** is fine as bookkeeping. With §10 a dying clock of 3-5 beats is about 40-70 ticks: roughly
  4-7 actions. That matches roughly the "seconds to a minute" window of hemorrhagic shock, without claiming
  precision. I could not find a clean seconds-to-collapse figure ([Mayo][mayo] gives the shock classes, not timings).

---

## 16. What already works, and should be kept through all of this

- One contest per blow, with margin carrying into penetration and vitals.
- Weapons from physics (mass, length, point, edge, head), and punch against resist.
- Named wounds by place, down before dead, bleeding as blood loss, and shock by CON.
- The clock with lead and recovery, overreach as the limit on reaction, and opportunity strikes by reach.
- Material, origin and craft on gear.
- The plate/mail/padded differentiation: gambeson stops cuts, mail stops cuts and passes impact, plate stops nearly
  everything but beaks and the gaps.
- The giant's mass (29-37 blunt) and its anti-shield trait.
- "The AI sees only what its character could see." That rule carries over directly to guards (§3a): the guard is
  visible, the intent is not.

---

# Part II: where combat meets the rest of the game

The brief widened (the user, 2026-11-29): melee stays the focus, but other systems are open to comment where they
mesh with it. These ten findings are about what feeds into a fight, what comes out of one, and what surrounds it.
Each was checked in the code. The numbers are probes, as in Part I.

## 17. XP comes only from fights won, which undercuts sneaking and talking

**Now.** XP is granted in `Battle` at a won fight: every foe's `xp`, killed or not (`src/game/battle.js`). Quests give
XP too. Sneaking past a group or talking it down gives nothing. A party that avoids a fight is poorer for it.

**Why it matters.** The philosophy makes combat, sneaking and talking "three settings of equal standing". XP is the
one reward every player feels, and it currently teaches them to fight. That will push players against the lethal
combat this document is trying to make. If every fight can kill a hero, the game must not pay only for fighting.

**Proposal: pay for the obstacle, not the method.** An encounter's XP is earned when it is *resolved*, by any of:

- killed;
- routed or yielded (§9);
- sneaked past without being noticed;
- talked down or bargained with;
- led into a trap or into another faction.

Data: the encounter's `xp` moves from the foes to the group, and the explore layer calls the same `grantXP` when a
group is passed or pacified. A small extra for *knowledge* (the first time the party learns a creature's weakness or
resistance) rewards the "knowledge matters more than level" line of the philosophy.

## 18. The ambush is only a head start, and sleepers wake as one

**Now.**

- An ambush starts the foes 10-20 ticks late (`clock.surprise` × `ambushFactor`).
- Until they act, their passive defence is "unaware" (3 instead of 6).
- Sleeping groups are found and approached in the explore layer, but the fight begins with everyone awake on the
  clock.

There is no way to kill a sentry silently, or to cut a sleeper's throat, and have the rest stay asleep.

**Why it matters.** This is the single best place for the sneaking setting to matter *in* combat. Historically it is
how a great many fights were won: night attacks, killing sentries, the knife in the dark. With §1's mortal wounds, a
helpless body struck by a dagger at the neck is dead, at any level. Stealth becomes a hard counter to a fortified
camp, and sentries, dogs, light and alarm bells become its counters. That is encounter-design balance.

**Proposal: a quiet phase before the fight.**

- While a group is unaware or asleep, the party acts on the explore map in *quiet time*: each action is a step or a
  blow.
- A blow at a **sleeping** body uses the passive `down` (0) and is helpless: `pierceNeed` −∞, so the point is in at
  a gap.
- A blow at an **unaware** waking body uses `unaware` (3).
- Each blow, and each body that falls, makes a **noise check**: the striker's Stealth against the best Perception
  among the foes that could hear it, at a TN by distance and the weapon (a dagger quiet, an axe loud, a body in mail
  louder).
- On a failed check the fight begins: the woken roll in normally, and the still-sleeping are woken by the alarm one
  beat later (`joinDistance` already does the rest).
- Data: `game.quiet` (noise TN by weapon class and armor; sleep depth by creature trait). Dogs and geese have
  `alarm` traits. Monsters with no sleep have none.

## 19. Bodies don't block missiles or spells

**Now.** `Terrain.lineCheck` tests only terrain features: walls, solid features, winds, darkness. Creatures are never
in the way. An archer behind three friends shoots a foe locked in melee with one of them, at no risk and at no
penalty. A spell bolt passes through bodies the same way.

**Why it matters.**

- *Realism.* Shooting into a melee was dangerous and rare. Archers in battle shot before the lines met or at the
  flanks. A man in front of you is cover.
- *Strategy.* Today formation means little to missiles. The front line protects nothing from arrows, and the back
  line can shoot anything it sees. This is the main reason a line-and-archers formation is less interesting than it
  should be.

**Proposal.**

- **Soft cover.** Each creature on the line of a missile or bolt, other than the shooter and the target, gives −2 to
  the shot's contest, up to −4.
- **Shooting into a melee.** A shot that misses a target who is adjacent to one of the shooter's friends, by a margin
  of 3 or less, strikes that friend instead (a roll by share if there are several), at the margin it missed by.
- **Covering with a shield**: an ally between the shooter and the target, with a shield, can cover against the missile
  as they can against a blow today (`defense.cover`). This is the pavise and the shield-wall against arrows.
- The AI already sees lines, so it would learn to step aside, or to shoot only when the line is clear.

## 20. Paralysis plus a helpless body is a guaranteed kill; with §1 it becomes an assassination spell

**Now.** Bind alone paralyzes a foe for one beat (CON resists). Paralysed means `helpless`, so a point needs no
margin to pass armor (`pierceNeed` −∞) and goes in past the P mitigation. Under today's severity cap that leaves a
severity-3 wound. Under §1 it is mortal or worse: a 3-point spell plus a dagger kills a fully armored knight of any
level.

**Position.** Magic that holds a body still *should* open its armor: that is the knight's real weak point (§6, §7).
It should not be cheaper and surer than wrestling the knight down. Two changes keep it strong but costed:

- Paralysis makes the body **held**, not helpless: gaps open (aim cost 0, §6), but the point still meets the
  padding's P mitigation.
- A Bind spell's strength sets how long the hold lasts, and every blow on the body is a fresh CON roll to break it.

The pin, the throw and the Bind spell then all do the same job (setting up the dagger) by different settings. That is
the differentiation the philosophy asks for.

## 21. Spell bolts can't be defended; arrows can't be dodged; the missile catalog is thin

**Now.**

- An ordinary shield can't block a spell bolt, and dodging is melee-only (`defense.dodgeMeleeOnly`,
  `defense.blockSpells: false`). A bolt that is cast lands, with a CON or WIL resist for conditions only.
- Arrows can be blocked (a shield blocks them 0.85-0.94 of the time) but not dodged.
- The ranged catalog is two bows, broadhead and bodkin, and the giant's boulder. There are no crossbows, slings,
  javelins or throwing axes.

**Why it matters.** Undefendable damage makes the caster a target that ignores the defensive game, which is fine when
bolts are weak against armor, as they are now. But with §1 and §2 the defensive game becomes the heart of melee. A
bolt that skips it will look either useless (if armor stops it) or dominant (if it ever reaches 12 points).

**Proposal.**

- Give bolts the same **body cover** as §19. Let a Strong (gathered) bolt be **dodged** at −2: its gathering is the
  telegraph.
- Keep shields unable to catch magic. That is a good hard counter for an enchanted shield.
- **Missile catalog (data only).** The historical answers to armor and shields are worth having, because each serves
  a different encounter:

  | Missile | What it is for |
  |---|---|
  | **Crossbow** (slow to span, high punch) | the anti-plate missile at short range; ruinous to reload in melee |
  | **Sling** (blunt; lead or stone) | winds and breaks bone through mail and padding; nothing against plate's spread |
  | **Javelin / pilum** (thrown, 1-2 a fight) | a hit on a shield lodges in it: the shield's blocks are at −2 until a 5-tick action pulls it out or the shield is dropped |
  | **Throwing axe or dart** | a short-range opener for skirmishers |

## 22. Healing leaves no marks, and thrust wounds never fester

**Now.** A long rest rolls d6 for the worst wound only: 1 worse, 2 nothing, 3-6 a step better (`src/rules/recovery.js`).
Wounds don't touch attributes (step E). A severity-3 wound takes about a week to mend. Once mended, nothing remains.

**Why it matters.** The philosophy wants preparation and knowledge to matter. Medicine is the exploring-setting skill
that answers combat's wounds, and today it only shortens the wait. Historically, wounds marked a body. Nine of the 28
Towton skulls had *healed* earlier wounds: veterans ([summary][towton-mhn]). Deep point wounds to the body killed days
later through infection more often than on the field.

**Proposal.**

- **Lasting injuries.** A severity-3 or worse wound to a limb or the head, healed without a surgeon (or on a heal roll
  of 1), leaves an **injury**: a lasting −1 to one attribute or a small penalty (a limp: −1 square a move; a stiff
  hand: +1 tick on parries). Surgeons and Physicians prevent it. Rare herbs or magic can mend it. Data:
  `wounds.lasting` by place.
- **Festering.** A point wound to the torso of severity 2 or more must be tended within a day. If not, the next long
  rest rolls against fever (CON against a TN; a failure worsens the wound a step). This makes §2's "points kill later"
  true over days as well as beats, and gives Medicine, herbs and the town healer a real role.

## 23. Encounters have only one objective

**Now.** A fight ends when one side is down, has fled out of reach, or has escaped. Every encounter is "kill or be
killed" unless the party runs.

**Why it matters.** Balance from encounter design needs encounter variety. With lethal wounds and morale, the
designer can say "you can't win this fight, but you don't have to." Objectives let a level-1 party do something in a
giant's lair, and let a level-10 party face a horde it cannot kill.

**Proposal.** Encounters in `places.yaml` may carry an **objective**:

- **reach** a square (and leave by it);
- **hold** a square for N beats;
- **free** or **carry** a person (a captive with its own stats; carrying uses the grappling and movement rules);
- **take** an object;
- **break** the foes' morale (§9);
- **silence** them before the alarm (§18).

The fight ends when the objective is met or fails. XP comes with the objective (§17). The tier tool (`tools/tiers.js`)
measures M against the objective, not against a wipe.

## 24. Weariness on top of fatigue on top of vigor: three stamina penalties in one fight

**Now.** A fighter's stamina is taxed three ways:

- the pool itself, with fatigue adding 20-40% to an action's ticks below half and a quarter;
- `vigor`, which scales damage from ×1.25 to ×0.75 with stamina;
- `weariness`, which takes 0.25 off the maximum per point spent, plus 1/32 an hour awake, up to 75%.

**Position.** The three-way stack is hard for a player to read, and it punishes the same thing three times. Keep
**fatigue** (ticks and, per §13, the contest) and **weariness** (it makes camp a decision, a good exploring-layer
link). Remove **vigor** (§13).

Show the player the weary maximum on the battle screen ("tired: 26 of 35"), so the cost of pressing on is visible
before the next fight.

## 25. The AI will need to learn the new choices

**Now.** The AI scores every option by `hitValue`: the expectation over margins, places and defences, through the
same `foresee` the preview uses. That design is a strength. Every rule proposed here goes through `Combat` functions
the AI already reads, so the AI learns them without special cases.

**The parts it won't learn by itself, and should be planned with the rules:**

- **Guards (§3a).** The AI must pick a guard: the one that breaks the foe's guard, or that covers the foe's best
  blow. It is a one-ply choice by `hitValue`, the same as today's blow choice. Mooks keep one fixed guard (§5's
  uncertainty).
- **Morale (§9).** The AI must know that killing the leader or dropping the first foe fast is worth more than its
  damage, and that a wavering foe isn't a threat. That is a `worth` term in `hitValue`, the same way conditions carry
  one now.
- **Shooting into a melee (§19).** It must count the chance of hitting a friend.
- **The afterblow (§2).** It must count the chance of being struck back.

## 26. Progression: power still comes from levels through the skill gap

**Now.** Skills give +1 a rank, linearly, and feed the defence contest at share 1. Skill points are the only thing
that grows with level (feats come from training). The probes in §4 show that this linear gap is what makes a level-10
fighter untouchable by a level-1.

**Why it matters.** The philosophy says power comes from reacting more, lasting longer and mitigating damage, and
that gear, preparation and knowledge matter more than level. Today skill rank is the main lever, and rank is level.

**Proposal.** §4's diminishing skill curve is the fix. In the same direction:

- **Feats as options, not numbers.** The guards and master strokes (§3) give the melee trees real options, as the
  magic trees have.
- **Gear as answers to settings.** The missiles (§21), the pavise (§19), and armor's gaps (§6) all add choices that
  depend on what the party expects to meet. That is the preparation the philosophy names.

---

# Part III: the case against (a steel man)

This is the strongest argument I can build against Parts I and II, made as if by someone who wants the current
system kept. Each item ends with a **verdict**: whether the argument changes my recommendation, and how. Where I still
hold the position, I say so. Where the argument wins, the recommendation changes here, and this part overrides the
earlier text.

## A. The case against the whole review

**A1. It is the wrong unit of realism.** HEMA is a discipline of the single duel: two people, one weapon each,
distances of centimetres, tempi of a fraction of a second. This game is a party of 3-6 against groups, run by one
player on a grid of arm's-length squares, in the style of old first-person CRPGs. The historical analogue of a party
fight is a skirmish, and in a skirmish the duel's refinements (guards, *Vor*, master strokes) mattered least.
Position, numbers, armor and nerve decided. Those are exactly what the current system already models well: reach,
flanking, overreach, armor, and the clock. Importing the duel's layer adds the realism of the wrong scale.

**A2. The review was written blind, and the plan already covers much of it.** The user asked for an assessment "free
of the context of what has been done". That is a good way to find problems, and a bad way to propose fixes.
`archive/docs/melee/OVERHAUL.md` already plans several of the same things, some in a different direction:

| This review | Already planned |
|---|---|
| one skill for the dodge (§4) | step I |
| scaling the skill gap (§4) | step I's die question, after step A's margin report |
| foes that flee or yield on CHA (§9) | step I's table |
| surprise on WIS (§18) | step I |
| cuts as limb-disablers (§2) | step G's damage-by-role table |
| the dagger-in-a-pin finish against plate and its gear answers (§6, §7) | step H |

Step G also **keeps the sweep "as the cut's and the crush's answer to numbers"**, directly against §12. A blind review
that proposes the same changes in a different shape costs a decision for nothing. One that reverses a planned rule
without engaging its reason is noise.

**A3. The numbers attacked were reached by measurement; the proposals have none.** Plate's regeneration was tuned in
the arena because plate was losing by exhaustion. The beat of 14 was chosen against 20 on measured waiting time.
Grappling costs, the sweep and the vital thresholds all have sim evidence in `sim/FINDINGS.md`. The review treats each
as a mistake on first principles. Every overhaul step so far that raised realism also raised deaths: step A took
valley deaths from 0.53 to 0.61 a fight, and step B to 0.69. Twenty-six untested changes, several of which make every
blow deadlier (§1, §2, §4's lucky hit, §14), are a wager that the party survives a combination no one has measured.

**A4. The historical evidence is weaker than it is presented.**

- Towton and Visby are massacres of routed or ill-equipped men, and the bone record keeps what reached bone.
- HEMA tournament double-hit rates come from people who do not fear death, using blunt weapons, under rules that
  score touches.
- The treatises are prescriptive (what a master teaches), not a record of what happened in fights.
- Williams's joule figures reach the review through secondary summaries that disagree on what they include.

None of this supports precise mechanics. Some of it supports nothing at all.

**A5. Variance compounds over a dungeon day.** About six fights come between long rests, and a fallen hero has to be
recruited again in the village. A CRPG's fun relies on recoverable mistakes. Mortal wounds, lucky hits, afterblows and
friendly fire each add a tail. Together they make one bad roll end a day's run, and the player's lesson becomes "save
often", not "fight better".

**Verdict.**

- **A2 wins.** Where the review and the overhaul plan agree, the plan's step owns the change, and this review is input
  to that step's report, not a separate track. Where they disagree (the sweep), the plan's reason stands until a sim
  says otherwise.
- **A3 wins on process.** No more than one of the deadly-making changes per step, each measured against deaths a fight
  and the overhaul's tempo targets before the next one.
- **A1 is half right.** It argues against §3 (guards and *Vor*), and I demote §3 below. It does not argue against §1,
  §5, §6 or §9, which are skirmish-scale facts: mass, armor, gaps and nerve.
- **A4 is fair on precision and wrong on direction.** I never tuned to a joule. I would still bet the house that a
  sword thrust does not pierce a breastplate, and that most fights end when someone runs.
- **A5 is the strongest general point.** It changes §1, §4 and §19 below.

## B. The case against each recommendation

**§1 Severity 4-5.**

- *Against.* The cap at 3 with 6 boxes is what makes down before dead a pillar. Every hero who goes down can be saved,
  which is where the drama of lethal combat lives for a player. The giant already counters plate: it downs a plate
  knight 36-45% of the time per blow and every time on the second, and it knocks back, knocks down, crushes shields
  and can't be parried. The tier tool measures it as hard.
- A "destroyed" band skips the dying moment that §10 wants. It makes the giant fight a coin flip on one block roll,
  where positioning stops mattering.
- Worst of all, it makes two-handers mortal against the unarmored. With §4 shrinking the dodge, the duelist (a whole
  style) has no setting left. That breaks "every style needs a use somewhere".
- Test 1 is already met: a bare stab downs 54% of the time at any level.

*Verdict: modified.* I hold that a giant's 30-point club must be decisive on a man; 36% is not "absolutely destroys".
But:

- *destroyed* applies only to blows from bodies of size above 1. Man-sized weapons top out at *mortal*: dying, and
  saveable.
- §1 and §4 must not land in the same step. The duelist mirror and the duelist against a two-hander must keep a
  setting where the duelist wins (`sim/styles.js`), or the mortal band's threshold rises.

**§2 Stop or kill, and the afterblow.**

- *Against.* Cuts already disable: the arm drops at severity 3, the leg fells, and a cut carries into the next place.
  Step G plans the rest.
- The afterblow reaction is another prompt on every hit, across 3-6 heroes.
- Doubles favour the side with more bodies to trade, which is nearly always the foes. Mooks are plentiful and heroes
  are scarce, so a rule that trades a hero for a goblin is a tax on the player.
- A thrust lead weakens the duelist again.

*Verdict: partly conceded.* Move the stop-or-kill split into step G, where it belongs. **Drop the afterblow reaction.**
Keep only what already exists (a committed blow completes) and show it. Drop the thrust lead. I keep the "points
fester, cuts stop" asymmetry in some form (§22's festering is the cheaper version).

**§3 Guards, *Vor*, master strokes, blind defence.**

- *Against.* This is A1 in full.
- HEMA guards mean things in continuous space (lines, angles, closing a line by a hand's width) that a square grid
  and a ten-tick clock can't represent. Reduced to tags with a "breaks" table, they are rock-paper-scissors. The
  equilibrium of rock-paper-scissors is a mixed strategy, which is randomness wearing a costume. Against an AI it
  becomes either exploitable pattern-reading or opaque.
- The current decision space is positional and economic (reach, the clock, stamina, flanking, whom to hit), which is
  what party-scale CRPGs do well.
- Blind defence (§3d) makes the reaction prompt's odds a guess, so the player feels cheated by numbers they couldn't
  read.
- Multiply the states by six heroes and the battle screen is a cockpit.

*Verdict: largely conceded.* I demote §3 from "first after §1" to **an experiment on the GM table** (`gm.html`), for
duels and named foes only, judged by a human playtest rather than a sim. I still hold that the core exchange is thin,
but A1 is right that a party game's depth should come from the party's positions. The cheaper answers already in the
plan, Feint and Read Intent (step I's Anticipation), carry the "reading" role. Blind defence is dropped.

**§4 The skill curve, one skill per defence, defensive load, the lucky hit.**

- *Against.* A dodge of 0.99 against a level-1 is the reward for investment. Skill points are trained and paid for,
  as gear is. A level-10 fencer *should* walk through militia, and the designer handles it by not sending militia, or
  by sending numbers.
- Overreach and flanking already wear down a lone defender, so defensive load double-counts.
- A 1% lucky hit, with mortal wounds, over thousands of blows in a campaign, is a guaranteed random hero death from a
  rat. That is A5 in its purest form.

*Verdict: split.*

- **The lucky hit is dropped.** The argument wins outright.
- **Defensive load is dropped**, pending step F's swarm measures. The plan's target, a level-8 hero losing near N = 4,
  is already met by overreach.
- **The diminishing curve and one skill per defence stand.** Both are already the plan's (step I). On the "reward for
  investment" point I hold my position: the philosophy says level matters less than gear, preparation and knowledge,
  and a linear skill gap *is* level.

**§5 Plate's costs.**

- *Against.* Askew et al. measured walking and running, not fighting. They didn't measure heat over a long fight,
  where armor stops a body shedding heat even standing still, so the regeneration penalty at rest has a case.
- Above all, they didn't measure the helmet. A visored helm narrows vision and muffles hearing, and *that* is a
  reason to dodge and react badly in plate, whatever the weight.
- Plate already beats mail 65% to 13% (step A). Moving its costs to the legs makes it stronger in most fights, and
  "everyone in plate" becomes the dominant build wherever plate can be bought.

*Verdict: modified.* The helmet argument is good, and it is the better model: put the reaction and dodge penalty on
the **head piece** (a visored helm −2 to dodge and to cover others; an open helm or a coif nothing), not on the
weight. The weight's cost stays in movement and heavy actions, and a small at-rest heat penalty remains in fights
longer than N beats. Measure plate against mail again (`sim/duels.js`). If plate's lead grows, raise the movement
cost rather than restore the arm ticks.

**§6 Gaps instead of penetration.**

- *Against.* The punch-against-resist roll with a margin already models a found gap: a 10% chance that an undefended
  longsword thrust gets through is "an armpit, sometimes".
- An explicit gap aim is another menu entry for the player and the AI to reason about.
- Making plate impenetrable without a setup makes plate mirrors long grappling slogs: clinch, hold, pin, throw, stand,
  repeated. Ringen im Harnisch is realistic and tedious in a click-driven UI. Step H's target (the plate mirror ends in
  12 rounds in 90% of fights) exists because it times out now.

*Verdict: mostly held, with one change.* This is the change I am most confident of historically, and step H already
wants the same answers to plate. The UI point is right, though: make the gap the **automatic result** of a point with
enough margin against plate (as contest `shift` is today), plus an aimed option only for the half-sword, not a new
menu entry on every thrust. Judge it by step H's 12-round target.

**§7 Cheaper grappling.**

- *Against.* Grappling was priced to stop pin-locks. A pinned body is helpless to the dagger. Cheap pins make any
  high-STR brute a kill machine, and monsters with `grip` (a giant's 5) become worse still.

*Verdict: modified.* No flat halving. Cost by the STR ratio only, so wrestling a weaker body is cheap and a stronger
one ruinous. Fold it into step H's pin-and-dagger target.

**§8 Giants' tempo, fists, getting under the swing.**

- *Against.* A slower giant is a weaker giant, and the user wants giants to destroy. Large animals are not slow
  strikers: tip speed grows with limb length. "Under the swing" gives a counter that may trivialise giants for agile
  builds.
- On the fist I have no good argument. The winding-only punch is a rule for untrained humans, and applying it to a
  STR-28 giant is a data slip.

*Verdict: modified.* Keep the ticks as they are. Lengthen only the **lead** (the telegraph), which gives a window to
react without making the giant hit less often. Keep the cramped club inside reach 2, but give the giant its stomp and
grab there, as §8 said. The fist fix stands.

**§9 Morale and yielding.**

- *Against.* Fleeing foes are the real slog of CRPGs: chasing a goblin across the map for its loot, or letting it go
  and meeting it again as a wanderer.
- A yield that opens a parley mid-fight is a modal interruption.
- Heroes immune to morale is an asymmetry that weakens the realism argument.
- Players will farm yields for ransom.

*Verdict: held, with fixes.* This is in step I's own table, so the principle is the plan's.

- A foe that breaks and gets out of sight is **gone**: its XP is earned (§17) and its loot is lost.
- A yield waits until the fight ends: it is a parley afterwards, not a pause.
- Ransom is capped by the faction's standing.
- The asymmetry is honest: the player decides their heroes' nerve.

**§10 The dying clock.**

- *Against.* Bandaging in a fight while foes act is suicide. The survival roll after the fight already captures the
  outcome with less UI. A countdown forces the player into a rescue that the AI never has to make in return.

*Verdict: held, narrowed.* Only mortal wounds (§1) start a clock. Other down bodies keep today's rule after the fight.
The AI can bandage its own leader, which is symmetric enough.

**§11 Location by cover and height.**

- *Against.* Visby's leg wounds reflect particular weapons and an ill-armored levy, and Towton's head wounds reflect
  a rout and the skulls that survived (the review said so itself).
- Moving shield share to the legs makes shields worse.
- It complicates the preview.

*Verdict: held, at low priority.* The height half is physics, not archaeology: a wolf can't reach a man's head. The
shield half can wait for a sim on shields' worth.

**§12 Dropping the sweep and Whirlwind.**

- *Against.* The user ruled the sweep in (R8), and step G keeps it as the answer to numbers.
- Without it, and with any loss of the lone defender's odds, the swarm wins further.

*Verdict: conceded.* Withdrawn until step G's measures show the sweep isn't needed against numbers. Whirlwind is a
capstone, not physics: it is fair game for the fantasy it is.

**§13 and §24, vigor.**

- *Against.* Vigor is the only attacker's reason to stay fresh beyond ticks. It rewards finishing fast, which is the
  treatises' advice.

*Verdict: held, narrowed.* Narrow it to ×0.9-×1.1. The tick cost of fatigue already rewards finishing fast.

**§14 Skill in undefended margins.**

- *Against.* It double-counts skill, and kills on the held and the sleeping are already near-certain.

*Verdict: conceded* for the held and the sleeping. It stays only for the *unaware but standing* case, if anywhere: a
step I question (DEX as precision is already in its table).

**§17 XP for the obstacle.**

- *Against.* Sneaking past leaves the obstacle in place. Pay for passing it and again for killing it later, and the
  game pays twice.

*Verdict: held, with once-per-group.* An encounter's XP is paid once, by whichever way first resolves it.

**§18 The quiet phase.**

- *Against.* It makes every camp a stealth puzzle with one best answer (kill them in their sleep). One noise check is
  a single point of failure. It is a new mode with its own UI.
- Realism cuts both ways: if sleepers die to a knife, the party's own camp, where wanderers come (`camp.wanderingChance`),
  becomes a death trap for heroes.

*Verdict: held, and the symmetry is accepted as a feature.* A watch kept through the night (step I gives it to WIL)
becomes a real decision. The "one best answer" is answered by encounter design: dogs, light, sentries in pairs and
bells. Limit the quiet phase to the first blow or two before an alarm roll, to bound the UI.

**§19 Body cover and friendly fire.**

- *Against.* Friendly fire is among the most hated mechanics in CRPGs. Most of this game's maps are dungeon
  corridors, where a front line blocks every shot, so the archer and the caster as styles collapse indoors. That
  again breaks "every style needs a setting".

*Verdict: modified.* Soft cover only, −1 a body, capped at −2. Friendly fire only on a shot at a foe *adjacent* to a
friend, shown in the shot's odds before it is taken. Measure ranged builds in the corridor places (`sim/crawl.js
temple`) before and after. If they fall more than a style's worth, cover goes.

**§20 Paralysis opening armor.**

- *Against.* Magic is meant to be risky, feat-heavy and powerful. A hard counter to the armored knight is exactly the
  differentiation the philosophy wants. Bind is resisted by CON and lasts one beat.

*Verdict: held.* The argument is right that Bind *should* counter knights, and my change keeps that: gaps open. It
only stops a three-point spell being a surer kill than the whole wrestling tree. It is needed only if §1's mortal band
lands.

**§21 Defending against bolts.**

- *Against.* Casters are the setting where armor and defence don't help. Making bolts defendable erodes that.

*Verdict: conceded.* Bolts stay undefendable. Only the soft body cover of §19 applies to them. The missile catalog is
content, and stands.

**§22 Lasting injuries.**

- *Against.* The user ruled in step E that wounds don't touch attributes, and that was a deliberate choice. Lasting
  stat loss for scarce heroes, whom it takes hours to grow, drives save-scumming.

*Verdict: conceded.* Lasting injuries are withdrawn. They contradict a recorded ruling for little gain. Festering
stays as an exploring-layer cost, which worsens a wound and never an attribute.

**§23 Objectives**, **§25 the AI**, **§26 progression.**

- *Against.* Objectives are content cost more than rule cost. The AI and progression points add nothing beyond §3 and
  §4.

*Verdict: held.* Objectives are cheap to the engine and the main tool of encounter-design balance. The other two stand
or fall with §3 and §4.

## C. What survives

After the case against, the recommendations rank like this. "Plan" means fold the change into that overhaul step's
report rather than run it separately.

| Keep (high confidence) | Keep, modified | Experimental | Withdrawn |
|---|---|---|---|
| §6 gaps (plan: H) | §1 mortal band; destroyed only for big bodies; not in the same step as §4 | §3 guards and *Vor*: GM table, duels and named foes only | §2 afterblow reaction; thrust lead |
| §8 giant fists | §5 penalty on the helm, weight on the legs | §11 shield half | §4 lucky hit; defensive load |
| §9 morale (plan: I) | §7 STR-ratio grappling | | §12 drop the sweep |
| §17 XP for the obstacle | §8 giant lead, not ticks | | §14 except unaware-but-standing |
| §20 paralysis holds | §10 clock for mortal wounds only | | §21 dodging bolts |
| §23 objectives | §13 vigor narrowed | | §22 lasting injuries |
| §4 curve and one skill (plan: I) | §18 quiet phase, bounded | | §3d blind defence |
| | §19 soft cover; friendly fire adjacent only | | |

---

## Order of work, and what to sim

Part III revises this table: where they differ, Part III's verdicts and its "What survives" table win.

Each step is small enough for one branch and one report. Numbers that come out of a step go to `rules.yaml` or
`config.js` as PROVISIONAL, with the evidence in `sim/FINDINGS.md`, as the working rules ask.

| Step | Change | Code or data | Sim to judge it | What success looks like |
|---|---|---|---|---|
| 1 | §1 severity 4-5 (mortal, destroyed); §10 dying clock | mostly data (`wounds`); `woundOutcome` and `addWound` | `node tools/tiers.js` (giants, ogres, trolls); `sim/crawl.js` on a place with heavy foes | Giant against a plate party: M rises; a plate fighter hit once is out ≥ 90%; bare stabs: mortal on vitals |
| 2 | §6 gaps; plate resist up; §14 skill in undefended margins; §7 grappling costs | data (`armor.yaml gaps`, `pierce`); `pierceNeed`, `blowBranches` | `sim/duels.js` knight mirror; brawler and duelist against knight | Armored kills move to dagger, beak and half-sword; knight mirror fights run longer and end on the ground |
| 3 | §5 plate costs moved; §8 giant tempo, size fists, under the swing | data (`armor.yaml`, `unarmed`, `traits`); `ticksFor`, `regen`, `moveTicks` | `sim/styles.js`, `sim/arena.js` open versus choke maps | Plate wins choke points by a wider margin, loses open ground to skirmishers; giant fights get longer and more varied |
| 4 | §4 diminishing skill edge, one skill per defence, defensive load, lucky hit | `skillEdge`, `defenseNumbersBase` | `sim/swarm.js`, `sim/duels.js --mirror` | Level-10 against level-1 dodge ≤ 0.9; a lone hero falls near N = 3-4 |
| 5 | §2 stop or kill wound kinds; thrust lead; afterblow reaction | data (`wounds.kinds`); a new reaction in `resolveAction` | `sim/duels.js` (cut versus thrust builds) | Unarmored duels: double-hit rate 10-25%; neither cut nor thrust builds dominate |
| 6 | §3 guards, Vor, master strokes, blind defence | new `data/guards.yaml`, feats; new state in `combat.js`; AI scoring | new `sim/guards.js`; AI against AI; and a human playtest | Decisions per exchange go up; the AI picks guards that break the opponent's ≥ 60% |
| 7 | §9 morale and yield | data (`monsters.yaml morale`); a check hook; a parley entry | `sim/crawl.js` fight length and mop-up time | Median fight shorter; a third or more of humanoid fights end by break or yield |
| 8 | §11 location mods; §12 sweep, whirlwind and fend; §13 fatigue; §15 | data mostly | `sim/locations.js` | Leg share up against shields; head share up for giants |

Part II's findings fit into this order:

- §17 (XP for the obstacle) and §23 (objectives) go with step 7, morale, since all three change how a fight ends.
- §18 (the quiet phase) goes with step 1: it is only decisive once a helpless blow can kill.
- §19 (body cover) and §21 (bolts and missiles) are a step of their own after step 4. Sim them with
  `sim/party-arena.js` on a map with a front line.
- §20 (paralysis) must land with step 1, or the mortal band turns Bind into a one-spell kill.
- §22 (lasting injuries, festering) is exploring-layer work with no fight sim. Judge it by
  `sim/crawl.js` days to recover.
- §24 goes with step 8 (§13).
- §25 runs alongside each step.

Step 6 is the biggest and the riskiest for the AI, which will need to learn guards. I'd prototype it as a duel-only
mode on the GM table (`gm.html`) before putting it in the game.

---

## Where I'm unsure

- **§3 (guards and Vor)** adds a layer the player must read. For a party of 3-6 run by one player, that is a lot of
  states to watch. A middle path: guards for heroes and named foes only, and plain mooks with one fixed guard per
  template.
- **§1's bands** (12 and 20 points) are first guesses. The risk is that heavy two-handers (14-16 S on the bare) now
  kill unarmored foes outright, which may be too swingy for parties. I lean that it is right (an unarmored man hit by
  a greatsword dies), and that encounter design (don't send the party unarmored at greatsword-wielders) handles it.
- **§5's plate dodge** makes the knight less helpless than today. If the giant matchup then softens, raise the void's
  stamina factor rather than return the double penalty.
- **The historical figures** are from secondary summaries (Williams's joules, Towton's counts, Visby's lower-leg
  pattern). They decide directions here, not the numbers.

---

## Sources

- Askew, Formenti & Minetti (2012), "Limitations imposed by wearing armour on Medieval soldiers' locomotor
  performance", *Proc. R. Soc. B* 279: 640-644 — [PMC][askew]; [Medievalists summary][askew-med]
- Fiorato, Boylston & Knüsel (eds.), *Blood Red Roses: the archaeology of a mass grave from the Battle of Towton*
  (Novak's chapter on battle trauma) — [JSTOR][towton-jstor]; summaries: [Military History Now][towton-mhn],
  [NPR][towton-npr]
- Visby 1361 mass graves (Thordeman 1939; Ingelmark) — [Medievalists][visby-med];
  [Historiska museet][visby-hist]
- Alan Williams, *The Knight and the Blast Furnace* (2003), as summarised in: [Physics Forums][williams-pf];
  [A Collection of Unmitigated Pedantry][acoup]; [Wratislavia Antiqua][wrat]; [Book and Sword][bookandsword]
- Afterblows and double hits in HEMA competition: [Scorecard data analysis][hema-dbl]; [TOTA][tota]
- Hemorrhagic shock classes: [Mayo Clinic][mayo]
- Vegetius, *De Re Militari* I.12 (the point against the edge)
- Treatise tradition (Liechtenauer's *Zettel* and glosses; Fiore dei Liberi, *Fior di Battaglia*; Codex Wallerstein;
  Gladiatoria) for guards, *Vor/Nach/Indes*, master strokes and armored wrestling: general reference, not quoted

## Probe scripts

`node sim/probe-blows.js` gives the single blows (§1, §2, §6, §8) and `node sim/probe-defence.js` gives the defence odds, the ticks and the regeneration (§4, §5, §8). They use `sim/lib.js` archetypes at levels 1, 5
and 10 and the hill giant from `data/monsters.yaml`. Their outputs are the "Now" figures above.

[askew]: https://pmc.ncbi.nlm.nih.gov/articles/PMC3248716
[askew-med]: https://www.medievalists.net/2014/02/limitations-imposed-by-wearing-armour-on-medieval-soldiers-locomotor-performance/
[towton-jstor]: https://www.jstor.org/stable/j.ctt1cd0nw1
[towton-mhn]: https://militaryhistorynow.com/2022/03/08/grim-visaged-war-inside-the-murderous-1461-battle-of-towton/
[towton-npr]: https://www.npr.org/sections/talk/2011/01/05/132655142/but-shakespeare-made-it-sound-so-pretty
[visby-med]: https://www.medievalists.net/2024/03/medieval-battle-injuries/
[visby-hist]: https://historiska.se/en/explore-history/history-hub/3d-skull-from-the-battle-of-visby/
[williams-pf]: https://www.physicsforums.com/threads/arrows-vs-plate-armor.856971/
[acoup]: https://acoup.blog/2019/06/21/collections-punching-through-some-armor-myths/
[wrat]: https://wratislavia.antiqua.uwr.edu.pl/wp-content/uploads/sites/573/2025/02/10-What-can-scientific-analysis-tell-us-about-the-effectiveness-of-medieval-arms-and-armour.pdf
[bookandsword]: https://www.bookandsword.com/?p=3697
[hema-dbl]: https://baegll.github.io/blog/tournament-design-and-incentives
[tota]: https://www.tota.world/article/2156
[mayo]: https://mayoclinic.org/medical-professionals/news/managing-penetrating-trauma/mac-20518677
