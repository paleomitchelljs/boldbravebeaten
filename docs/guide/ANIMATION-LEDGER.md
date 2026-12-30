# Character fixes and animations for the temple dungeon (plan and log)

Started 2026-10-28 at the user's request. The user lifted the "never animate" rule for this plan only; making new
characters (`create_character`) is still off. Work it top to bottom. Tick each step, write what it actually cost
in the ledger, and commit after each character so the work can stop and pick up again at any point.

**Budget:** 265 generations at the start (not 300; `get_balance`). They refill 2026-11-24.

**Order (the user's):** Beren, Cyrus, Arvir, Spawnee, Jabiku, Lorc; then the lizardfolk (all but Lizardfolk_Alt2, the
armored knight), the Avatar of Fear, the golem, the alligator, the gorilla and the skeleton. For each one: fix the
sprites that would glitch (weapon errors first, then mirrored hands), then a strike, then one death sprite. Idles come
last, and only if generations are left.

## How

- **A fix to a walk direction:** v3 from the rotation (`action_description` "walking forward, <weapon> in right hand
  and <shield> on left arm kept in place", `frame_count` = the original's, `keep_first_frame: false`; 1 gen). The
  template walk was tried first for Beren and Cyrus and lost the shield or the sword again; v3 kept them every time.
  Then pad the frames to the original group's canvas (centred), make a lossless GIF (scratch `gif.py`), upload it
  (`get_upload_url`) and `save_to_asset` it into `character:<id>:<dir>:<walk group>`; delete the extra group; re-pull.
- **A bad frame or two at the end of a clip** (a smear, a turn to face the viewer): replace them with the clip's frame
  0 (the standing pose) the same way. Free.
  Until a fix lands, leaving a bad direction out of `art.yaml`'s `walks` makes the engine use the walk one step off.
- **Stray pixels** (specks, ghost tails, a lone shadow): fix them in the repo's PNGs by hand (free) and save them back
  with `save_to_asset` so a re-pull keeps them.
- **A strike:** v3, `action_description` for that character's weapon, 6 frames. Heroes get all 8 directions: a mirror
  swaps the weapon hand, which is the glitch we are fixing. Monsters without a weapon get 5 (S, SE, E, NE, N); the
  game mirrors the other 3 (`a clip missing a direction plays its mirror twin`). Try south first and look at it before
  doing the rest.
- **Death:** v3, south only, "collapses and falls to the ground, dead", 6 frames (1 gen). The last frame is the death
  sprite. The engine has no `death` clip yet (a fallen figure is a rotated idle); wiring it is step E below.
- **Idle:** template `breathing-idle` (4 frames, 1 gen a direction). Heroes 8 directions, monsters 5.
- After each character: `node tools/pixellab-pull.js <Folder>`, add the clip to `data/art.yaml`, update the
  README row in `art/characters/pixellab/README.md`, then run `node --test` and `node tools/validate.js` and commit.

## Inspection (2026-10-28, from contact sheets of every rotation and walk frame)

Hands: in a south view the right hand is on the viewer's left; SE has it on the viewer's left, NE and NW on the
viewer's right; in E and W views the weapon is in front.

| Character | Weapon errors | Mirrored hands | Specks | Verdict |
|---|---|---|---|---|
| Beren | none | walk SE and walk NW: sword and shield swapped (the rotations are right) | — | regenerate walk SE, NW |
| Cyrus | walk S frames 0-1: no cutlass; walk NE frame 3: hilt with no blade | walk NW: blade on the wrong side | — | regenerate walk S, NE, NW; south rotation from the others (the user) |
| Arvir | walk W frames 4-5: no sword | — | walk S frame 5: a smudge at the feet | regenerate walk W |
| Spawnee | — | walk SW: shield on the wrong side | — | regenerate walk SW |
| Jabiku | — | rotations SE, N, NW hold the staff in the left hand (S, SW, NE in the right) | — | N: mirror the N view (a robe from behind; free). SE, NW: one `edit_image` of both (10-25 gens), late |
| Lorc | — | — | — | nothing |
| Lizardfolk_Alt (Idle) | unarmed | — | walk S f3, SE f2, NW f3, SW f2 | hand fix |
| Dread shaman | — | staff hand changes as for Jabiku (SE, N, NW, and their walks) | — | low: an `edit_image` of the rotations, then new walks; 30+ gens, probably not this cycle |
| Lizardfolk_Varanus | unarmed | — | walk N f1: a ghost tail | hand fix |
| Lizardfolk_Warrior | unarmed | — | — | nothing (the south walk barely moves; known, leave it) |
| Avatar of Fear | unarmed | — | — | nothing |
| Golem | unarmed | — | walk N f0: a speck at the tail | hand fix |
| Alligator | — | — | SW rotation has a shadow, the others none | hand fix |
| Gorilla | — | — | walk N f2: a speck at the feet | hand fix |
| Skeleton | — | — | the N rotation and walk N have a shadow, the others none | hand fix |

## Steps (estimated cost in brackets)

### A. Priority characters
1. [x] **Beren**: walk SE, NW [2]; strike ×8, sword slash [8-16]; death [1].
2. [x] **Cyrus**: south rotation regenerated with the SE/SW views as reference (`edit_image`) [10-25]; walk S, NE, NW
   [3]; strike ×8, cutlass slash [8-16]; death [1].
3. [x] **Arvir**: walk W [1]; strike ×8, sword slash behind the shield [8-16]; death [1].
4. [x] **Spawnee**: walk SW [1]; strike ×8, curved-sword slash [8-16]; death [1].
5. [x] **Jabiku**: N rotation mirrored [0]; strike ×8, overhead staff blow [8-16]; death [1]. (SE/NW staff hand: step C.)
6. [x] **Lorc**: strike ×8, draw and loose an arrow [8-16]; death [1].

### B. Monsters (5 directions each, mirrored)
7. [ ] Specks and shadows by hand on Lizardfolk_Alt, Varanus, Golem, Alligator, Gorilla, Skeleton [0]. Moved to the
   end (after step 18): only Lizardfolk_Alt walk S frame 3 has a detached speck; the rest touch the figure or share its
   colours, so they need picking by hand, and none is a weapon or mirroring error.
8. [x] **Lizardfolk_Alt** (Idle): claw swipe ×5 [5]; death [1].
9. [x] **Dread shaman**: staff strike ×5 [5]; death [1].
10. [x] **Lizardfolk_Varanus**: bite-and-claw ×5 [5]; death [1].
11. [x] **Lizardfolk_Warrior**: the bite exists facing S; add SE, E, NE, N [4]; death [1].
12. [x] **Avatar of Fear** (128 px; 2-3 gens a direction): claw sweep ×5 [10-15]; death [2-3].
13. [x] **Golem** (80 px; one figure for clay, iron and stone): two-fisted slam ×5 [5-10]; death [1-2].
14. [x] **Alligator** (quadruped template; has `attack`): attack ×5 [5]; death (v3) [1].
15. [x] **Gorilla** (80 px): pound ×5 [5-10]; death [1-2].
16. [x] **Skeleton**: claw swipe ×5 [5]; death [1].

Estimated A+B: about 150-230.

### C. If generations are left (in this order)
17. [x] Idles, breathing (heroes ×8, monsters ×5): Beren, Cyrus, Arvir, Spawnee, Jabiku, Lorc, then the monsters in
    the order above.
18. [x] Jabiku SE/NW staff hand (done before the monster idles: the user ranked mirroring above idles) (`edit_image` of both) [10-25].

### D. Later (not this cycle)
- Dread shaman staff hand (rotations and walks).
- Lizardfolk_Alt2 (the knight): walk, strike, death. Left out on purpose (the user).
- Jabiku walk (has none).
- The rest of the library: Krump (walk or a clean hop, strike, death; the jump loses the sword), Crusader (walks,
  strike, death), Tevax (strike, death; may be regenerated), Raptor (to be regenerated; wanted in the labyrinth, 2026-10-28: walk, strike, death, idle), Bear (death), Warrior woman
  (death), Goblin green and orange (walks, strike, death), Gowra (walk, strike, death), Singe (flight N/S, strike,
  death), Snake person (walk, strike, death), Spectre (strike, death), Farmer and Old man (none needed).

### E. Engine
- [ ] A `death` clip in `art.yaml`: a fallen pixellab figure shows the clip's last frame (or plays it once as it falls)
  instead of a rotated idle.
- [ ] A longer lunge when a figure has a strike clip (the lunge is 400 ms; 6-9 frames flash by). Look in play.

## Where it stands (2026-10-28, 5 generations left)

Steps A, B, 17 and 18 are done: every character on the list has its glitches fixed, a strike, a death and an idle,
wired in `data/art.yaml` and seen drawing in headless Chrome. Left, all free:
- Step 7 (specks): Lizardfolk_Alt walk S f3 (a detached speck), SE f2, NW f3, SW f2; Varanus walk N f1 (ghost tail);
  Golem walk N f0; Gorilla walk N f2. Fix in the PNGs and `save_to_asset` them back so a re-pull keeps them.
- Done: the shadows. The skeleton's N view, N walk, and the first frame of its N idle and strike drew a flat grey
  shadow (52,52,52) no other view has; the alligator's SW view had a heavy one (50,49,49; its south views keep their
  small jaw shadow, which every south clip shares). Cleared and saved back to PixelLab.
- Done: outline repair. The first `gif.py` used black for its transparent palette slot and let Pillow optimise, so on
  every frame after the first the figure's outermost pure-black outline rows and columns were dropped. That hit the
  saves of Beren's E strike and NW/SE walks, Arvir's W walk and Spawnee's SW walk (Cyrus's outline is not pure black,
  so his came through). The originals were gone; the outline was redrawn by rule (a black pixel beyond each edge
  pixel on the cropped sides; on intact frames this rule recovers ~86% of the outline) and saved back. Any future GIF
  must round-trip exactly before upload: the transparent slot is now magenta and `optimize=False`.
- For the user to judge: the Avatar's south strike ends in a burst of fire at its fists (no fire in its rules); Cyrus's
  strikes end on a frame where the blade looks doubled; the alligator's death lies flat rather than belly up; bodies
  lie about two squares long.
- Not this cycle (needs generations): the Dread shaman's staff hand (its SE, N, NW views and their clips; ~30 gens).

## Ledger

| Step | Asked | Charged | Balance after | Notes |
|---|---|---|---|---|
| start | | | 265 | |
| Beren | walk SE, NW (template) | 2 | | shield lost; deleted |
| Beren | walk SE, NW (v3) | 2 | | good; saved into `Walking` |
| Beren | strike S (low sweep), strike S (overhead) | 2 | | kept the overhead one (`Strike2`) |
| Beren | strike ×7 more, SW re-rolled | 8 | | SW lost the sword in 2 frames; E last frame a smear, replaced by frame 0 |
| Beren | death S | 1 | | good first time |
| Cyrus | south rotation (`edit_image`, reference SW) | 10 | | good |
| Cyrus | walk S, NE, NW (template) | 3 | | S, NE good; NW lost the sabre |
| Cyrus | walk NW (v3) | 1 | | good |
| Cyrus | strike S ×2, strike ×7 more | 9 | | 2nd try kept the vest; NW, W last frame turned to face the viewer, replaced by frame 0 |
| Cyrus | death S | 1 | | good |
| Arvir, Spawnee | walk W, walk SW (v3) | 2 | | good; saved |
| Arvir | strike ×8, death | 9 | | all good first time |
| Spawnee | strike ×8, death | 9 | | all good first time (NW blade glows cyan: kept, she is a spellsword) |
| Jabiku | N rotation mirrored | 0 | | SE and NW are exact mirrors of SW and NE, so they stay left-handed until step 18 |
| Jabiku | strike ×8, death | 9 | | good; in W/NW/SW the staff swings behind him for a frame (a wind-up) |
| Lorc | strike ×8, death | 9 | | good first time |
| Lizardfolk_Alt | strike S (an orange club appeared), re-roll "bare-handed", ×4 more, death | 7 | | good after the re-roll |
| Dread shaman | strike ×5, death | 6 | | good; the staff keeps changing hands as in its standing views |
| Varanus | bite ×5, death | 6 | | good |
| Lizardfolk_Warrior | bite SE, E, NE, N; N re-rolled ("seen from behind"); death | 6 | | N first turned to face the viewer |
| Avatar of Fear | strike ×5 (3 a direction, 160-px canvas), death | 18 | | the S strike ends in a burst of fire at its fists: the user's call whether to keep it |
| Golem | slam ×5 (N cost 2), death, death re-rolled | 8 | | 1st death: a halo, no fall |
| Gorilla | strike S, re-roll, ×4 more, death | 7 | | 1st barely moved |
| Alligator | template `attack` S (it shrank sideways mid-clip; deleted), v3 bite S | 2 | | |
| Skeleton | claw ×5, death | 6 | | good |
| Alligator | bite SE, E, NE, N; N re-rolled; death | 6 | 116 | N first turned sideways mid-clip |
| Beren | idle S (v3, 4 frames + the standing view) | 1 | | good: a gentle breathing loop |
| Jabiku, Lorc | idle ×8 each | 16 | | good |
| Jabiku | SE, NW views (`edit_image`, 2 frames, 10); strike and idle SE, NW again (4) | 14 | ~60 | staff now in the right hand in every view; held across the body in those two |
| Monsters | idle ×5 each (Avatar 2 a direction) | 51 | 5 | all good; the skeleton's N idle starts on the standing view with the stray shadow (step 7) |
| Beren, Cyrus, Arvir, Spawnee | idle ×8 each (Beren's S above) | 31 | | all good; some drift (Cyrus's sabre sinks facing N): idles play ping-pong (`pingpong: true`) so they never jump |

## Cycle 2 (2026-10-31): the rest of the library and the user's four new characters

The user, 2026-10-31: "pick up generating the still missing animations from before as well as the animations for
these new characters." Balance at the start: 2190 generations (refill 2026-11-24). Same methods as above. Order, by
what the next dungeon (the fire-goblin mine, exeomo-build-notes.md (git history)) needs first:

1. [x] Goblin, orange (the fire goblin) and green: walk ×8 (orange has N, S), claw strike ×5, death, idle ×5.
2. [x] Singe (the red drake): strike ×5 (bite), death. Flight N/S if the hovering wingbeat doesn't serve.
3. [~] The new four (the user's, 2026-10-31), each walk ×8 (v3), strike ×8, death, idle ×8:
   Hooded_Knight (e10aeecc, 72 px; sword and wolf shield), Dragonborn_Scimitars (713108d2; two scimitars),
   Orc_Warrior (3f1f5df5; falchion and skull shield), Mummy_Lord (f9fecb8f; bat-headed staff).
4. [ ] Section D, in its order: Dread shaman staff hand; Lizardfolk_Alt2 (walk, strike, death, idle); Jabiku walk;
   Krump (walk, strike, death); Crusader (walks, strike, death); Tevax (walk NE/NW, strike, death); Bear death;
   Warrior woman death; Gowra (walk, strike, death); Snake person (walk, strike, death); Spectre (strike, death).
   Raptor skipped: PixelLab's copy lacks the tail redrawn by hand in the repo; it waits on the user's regeneration.

### Ledger (cycle 2)

| Step | Asked | Charged | Balance after | Notes |
|---|---|---|---|---|
| start | | | 2190 | |
| Goblins (orange, green) | walk 6+8 (template), claw strike ×5 each, re-roll of orange S (drifted dark red; deleted), death ×2, idle ×5 each | 37 | | good; the strikes are a modest rake |
| Singe | bite ×5, death | 6 | | the bite is mostly wingbeat with a small snap |
| Hooded knight, dragonborn | walk S, strike S (each), knight death; knight walk ×7, strike ×3 | 15 | 2122 | walks shuffle but keep the weapons |
| Mine tiles (4 pro sets) | basalt, lava, masonry, gnome stone | 100 | | see assets/wip/ember/README.md (not character work, logged here for the balance) |
| Item icons | one 64-cell object sheet | 10 | | assets/wip/icons/README.md |
| Raptor_Red (the user's new raptor) | walk ×8, bite ×5, death, idle ×5 | 19 | | good; the south bite barely shows (seen head on) |
| Hooded knight | strike ×4 more | 4 | | good |
| Dragonborn | walk ×7, strike ×7, death | 15 | | walks shuffle; strikes cross the blades |
| Orc warrior | walk ×8, strike ×8, death | 17 | | NE strike turned the shield into a white disc and SE lost it: both re-rolled |
| Mummy lord | walk ×8, strike ×2 (the 1st lost its helm flames; deleted) then ×7, death | 17 | 1948 | |
| Outside (village, swamp, hills) | 3 pro tilesets, 24 props | ~115 | | assets/wip/outside/README.md (not character work) |
| Thrusts (the user, 2026-11-01: every non-archer hero a swing and a thrust) | Beren ×8 (`Thrust`; W re-rolled: the point went behind him); Cyrus S ×2 (1st raised the blade to the side and made it straight; deleted), ×7 (`Thrust2`; E, W re-rolled: blade drawn back); Jabiku S ×2 (1st swung the staff round and kept it level; deleted), ×7 (`Thrust2`) | 32 | | Jabiku jabs with the butt in SE, N, NW, SW, as the rules have it; Cyrus E frames 4-5 show the sabre in both hands for a moment |

| South, Tarnhold, grassland (not character work) | 18 pro tilesets, ~70 props, 4 object animations | ~610 | | assets/wip/south/, assets/wip/tarn/ |
| Tarnhold second pass, the orc valley (not character work, 2026-11-08) | 19 pro tilesets (one road re-rolled), 5 prop sheets | ~525 | 2117 | assets/wip/orc/ |
| Tarnhold and orc valley art refinement (not character work, 2026-11-08) | 6 pro tilesets (slopes, rings, the overlook; 2 unused), 2 decor sheets, 24 map objects (props, 2 inpaint tries unused) | 323 | 1658 | assets/wip/orc/, assets/wip/orc2/ |

## Cycle 3 (2026-11-01): the recruits and the new creatures

The user, 2026-11-01: "the unused hero characters ... milling about in the starting town ... Some of them need more
animations. ... then I'd like the new creatures I've added to PixelLab to have animations added." All v3, 64-80 px.

| Step | Asked | Charged | Notes |
|---|---|---|---|
| Crusader | walk ×8 (6 frames), strike ×8, idle ×8, death | 25 | strike N frames 3-4 and SE 3 flashed white: patched with neighbouring frames in the repo |
| Kalavar (Orc_Warrior), Jadier (Dragonborn_Scimitars) | idle ×8 each | 16 | good |
| Venril | glide ×8 (its own idle was there), strike ×8, death | 17 | |
| Xalgoz, minotaur, hill giant, lizardfolk skeleton, wolf, lion, grizzly, orc, gnoll | death each | 9 | |
| Xalgoz | walk ×8 (its own south scary-walk kept), strike ×8 | 16 | strike N 3, S 3 and SE 4-5 flashed: patched |
| Minotaur | walk ×8, strike ×8 (fist and horns) | 16 | good |
| Hill giant | walk ×8, strike ×8 (both fists: they swelled into red mitts; kept in the folder, unused), sweep ×8 (`Sweep`, used) | 24 | |
| Lizardfolk skeleton | walk ×8, strike ×8 | 16 | good |
| Grey wolf | trot ×8, bite ×8 | 16 | good |
| Lion | walk ×8, pounce ×8 | 16 | good |
| Grizzly | walk ×8, rear-and-swipe ×8 | 16 | S and SW frames 3-4 flashed: patched |
| Orc (the blue brute; its chain-mail state not animated) | walk ×8, punch ×8 | 16 | the cape flies about in the punch |
| Gnoll (blue-grey; its white state not animated) | walk ×8, claw ×8 | 16 | N strike loses a third of the figure mid-lunge (seen from behind): kept |
| | | balance 841 | idles for these nine not made (about 72) |

## The mine's new figures and a familiar (the user, 2026-11-04)

The user: "getting the orange skinned goblin sprites, the Efreeti, and one familiar in place are the priorities in that
order. Could you please generate the animations and poses for them". 183 generations at the start, 86 at the end.
The calls below come to 57 by their receipts; the balance fell 97 (the rest is not accounted for here: other use of
the account the same day, perhaps).

| Character | Clip | How | Receipt |
|---|---|---|---|
| Goblin warlord (orange) | walk ×8 | template walking-6-frames; SE, E, NW dropped the halberd: deleted, redone in v3 into the same group | 8 + 3 |
| | halberd chop ×5 | v3, 6 frames (south first, then 4) | 1 + 4 |
| | death (south) | v3 | 1 |
| | breathing idle (south) | template; not wired (south only) | 1 |
| Goblin shaman (orange) | walk ×8 | template walking-6-frames | 8 |
| | fire cast ×5 | v3 | 1 + 4 |
| | death (south) | v3 | 1 |
| Efreeti | walk ×8 | template walking-6-frames | 8 |
| | flaming punch ×5 (`Strike2`) | v3; the first `Strike` (south) had a shapeless smoke frame: deleted. SE frame 4 washed out: replaced by frame 3 in the repo (a re-pull brings it back) | 1 + 1 + 4 |
| | death (south, into embers) | v3 | 1 |
| Fae drake | hover ×5 (8 frames) | v3, played standing and moving | 4 + 1 |
| | bite ×5 | v3 | 5 |

Left for later: idles for the warlord (4 more directions), the shaman and the Efreeti (breathing-idle, 5 each); the
drake's death; Tylo (its south view needs fixing first).


## The mine's fire creatures, and a bat and a spider (the user, 2026-11-07)

The user: "I'd also like the animations updated, including a few new ones added like a floating imp, floating efreet,
lava beetle, fire elemental, and more." 2975 generations at the start (with the mine's tiles and decor), 2664 at the
end; the animation calls below come to about 101. All v3, monsters 5 directions (the game mirrors the other 3).

| Character | Clip | How | Charged |
|---|---|---|---|
| Imp (hovering state) | wingbeat SE, E, NE, N | appended to the user's own south clip (`Hover`) | 4 |
| | claw rake ×5, death | | 6 |
| Efreeti | float ×5 (`Float`) | the first south folds its arms one way only: played ping-pong. A second try (`Float2`, legs dangling) barely moved: deleted. E re-rolled (rings of fire round its legs) | 1 + 1 + 4 + 1 |
| Lava beetle | scuttle ×5, bite ×5, death | E walk re-rolled (the shell flashed white); N bite re-rolled (a white bar), still shows a mouth for 3 frames; first death sprang back to life on its last frame: re-rolled | 5 + 1 + 5 + 1 + 1 + 1 |
| Fire elemental | flicker ×5, punch ×5, death | first south punch dissolved into a blob, first death sprang back: both re-rolled | 5 + 1 + 5 + 1 + 1 |
| Giant bat | wingbeat ×5, bite ×5, death | N bite frames 3-4 flashed white: patched in the repo | 11 |
| Black widow | crawl ×5, bite ×5, death | E and NE bites grew a fanged mouth on the abdomen: re-rolled; E frame 6 patched | 11 + 2 |

Not animated (the user's other new figures): the badger-man, Sorkvild the Raven, the troll knight.

## Cycle 4 (2026-11-08): the orc valley's and the mine's new figures

The user: "There are a lot of new monsters and NPCs and states that need the canonical set of animations. Most of the
monsters needed to fill out the orc valley and the mine have now been generated, and should be prioritized."
1578 generations at the start. The canonical set: walk ×8, strike, death (south), breathing idle. Armed figures get
the strike and idle in 8 directions (a mirror swaps the weapon hand) and v3 walks (the template drops weapons);
unarmed ones 5 directions, mirrored, and the template walk. South strike first, looked at, then the rest.

Order: the mine (goblin king, gnome miner, the two gnome surveyors, the clockwork gnome, the bronze clockwork spider),
then the orc valley (orc emperor, ambassador, the orc's chain-mail state), then the mine's leftovers (warlord idle
×4 more, shaman and efreeti idles, the fae drake's death). Not this pass unless the user says: the fire giant,
Nagafen (168-232 px: costly), the Sarnak, Burynai, Daedroth, guar, werewolf, Kregon, and the other new states.

| Character | Clip | How | Charged |
|---|---|---|---|
| Goblin king | strike ×8 (sceptre blow), death, walk ×8 (v3), idle ×8 (v3) | N, NW lost the sceptre, SW turned into a fireball: re-rolled ("the sceptre always visible, no magic"). His SW standing view holds no sceptre, so the SW strike draws one in | 11 + 1 + 8 + 8 |
| Orc emperor | strike ×8 (spear thrust), death, walk ×8 (v3), idle ×8 | NW lost the spear, W thrust behind him: re-rolled. The template idle dropped the spear in SE, E, NE, N, SW: those redone in v3 | 10 + 1 + 8 + 13 |
| Ambassador | strike ×8 (curved-sword cut), death, walk ×8 (v3), idle ×8 (v3) | E re-rolled twice (a burst of fire; a white arc that hid the blade); the third ends turned away: its last frame is frame 0 in the repo (a re-pull brings it back). The S strike flashes white at the tip for a frame | 10 + 1 + 8 + 8 |
| Orc, chain-mail state | punch ×5, death, walk ×8 (template), idle ×5 (template) | E punched backwards: re-rolled | 6 + 1 + 8 + 5 |
| Gnome miner | pick blow ×8, death, walk ×8 (v3), idle ×8 (v3) | SW ended in a white swirl: re-rolled | 9 + 1 + 8 + 8 |
| Gnome surveyor, gnome surveyor (woman) | walk ×8 (template), shove ×5, death, idle ×5 (template) each | good | 19 + 19 |
| Clockwork gnome | punch ×5, death, walk ×8 (template), idle ×5 | the first death stood still: re-rolled ("topples over backwards") | 5 + 2 + 8 + 5 |
| Bronze clockwork spider | bite ×5, scuttle ×5 (v3), idle ×5 (v3); no death | the first bite barely moved (re-rolled as a lunge). Three deaths ("collapses", "legs fold", "flips onto its back") all left it standing: dropped, so a dead spider is its standing view on its side | 6 + 3 + 5 + 5 |
| Goblin warlord | idle SE, E, NE, N (v3, halberd) | good | 4 |
| Goblin shaman | idle ×5 (template) | good | 5 |
| Fae drake | death (south: wings fold, it drops) | good | 1 |
| | | balance 1358 (220 spent) | |

Left for later (the user's other new figures, not in the two areas): the fire giant, Nagafen (168-232 px), the Sarnak
(and its ghost and skeleton), the Burynai and its warrior, the Daedroth (three states), the guar (two), the werewolf,
Kregon, Krump without a sword, the minotaur with a double axe, the black widow's long-legged state, the spear snake
person, the gnoll's white state; the efreeti's idle (it floats, so its `Float` plays standing).

## The deep mine: the dragon, the fire giants (the user, 2026-11-08)

The user: "Please go ahead and animate Nagafen: he's the centre piece of the mine", and, of the fire giants, "If we have
an obvious need for a simple variant, like an armored fire giant, please go ahead and generate it." 1358 generations
at the start, 964 at the end (394, tiles and props included). Plan of the places: exeomo-build-notes.md (git history) §5.

| Character | Clip | How | Charged |
|---|---|---|---|
| Nagafen (168 px; Angry 232 × 188) | fire breath ×5 from the wings-spread state (`Strike`), walk ×5, death, idle ×5 (all v3) | the breath costs 6 a direction at its 256-px canvas; facing N it is a white blast seen from behind (kept) | 30 + 18 + 3 + 13 |
| Fire giant (100 px) | walk ×8 (template), burning-fist punch ×5, death, idle ×5 (template) | the punch ends in a white fire burst at the fist; facing E the figure goes half-transparent for two frames (kept) | 8 + 10 + 2 + 5 |
| Fire giant states: Armored, Wizard, King | `create_character_state` (128, 112, 128 px canvases) | the user's permission above; one character, three states | ~65 |
| Armored | greatsword cut ×8, death, walk ×8, idle ×8 (v3) | SE turned his armour gold, NW broke into a brown ring: re-rolled. Most directions swing a sword trailing fire (kept: they are fire giants) | 29 + 3 + 23 + 15 |
| Wizard | staff fire-burst ×8, death, walk ×8, idle ×8 (v3) | W washed out pink-white: re-rolled | 18 + 2 + 16 + 9 |
| King | maul blow ×8, death, walk ×8, idle ×8 (v3) | SW turned the maul into an orb: re-rolled; the SE idle drew a puff of smoke twice: frames 0-1 replaced by 3 and 2 in the repo (a re-pull brings it back) | 24 + 2 + 21 + 18 |
| Citadel tiles and props | 2 pro cliff sets (giant-cut flagstones under dressed basalt walls, and under black glassy cavern rock), 16 props | `assets/wip/ember/deep/build.py` | 50 + 10 |

## Cycle 5 (2026-11-08): the kobolds

The user: "I have made the kobold sprites we need to finish off the cinder mine areas, I believe. They need animating
still." Ten 48-px figures in four PixelLab groups (Kobold: plain, spear, bone bow; Kobold_Warrior: patchwork coat,
spear, bone bow; Kobold_Skirmisher: the red-hat and brown-hat fencers; Kobold_King; Kobold_Necromancer). 854
generations at the start. The canonical set: strike (8 directions armed, 5 unarmed), death (south), walk ×8 (v3 for
the armed, which keeps the weapon; template for the two unarmed), idle (v3 ×8 armed, template ×5 unarmed).

| Character | Clip | How | Charged |
|---|---|---|---|
| All ten | south strike first, looked at | the necromancer threw a fireball despite "no fire" (re-rolled as a staff blow); the brown-hat fencer's blade vanished mid-lunge (re-rolled: "the thin rapier blade ... always visible"); both claw rakes barely moved (re-rolled: "leaps forward and slashes hard ... arms sweeping wide") | 10 + 4 |
| Armed eight | strike, the other 7 directions | good | 56 |
| Unarmed two | strike SE, E, NE, N | good | 8 |
| All ten | death (south) | all fall cleanly | 10 |
| All ten | walk ×8 | good; weapons kept | 80 |
| Unarmed two | idle ×5 (template) | | 10 |
| Armed eight | idle ×8 (v3, 4 frames) | the plain hunter's south idle has no bow: its south standing view has none (re-rolled once, same) | 64 + 1 |
| | | balance 446 (408 spent this session, tiles and props included) | |

Also this cycle (not characters): the dens' 16 props (10), the desert's five tilesets (5 × 25), its 16 props, palms
and tower (30).

## Cycle of 2026-11-24: W1 tiles and the user's newer figures

The user: tiles for the W1 open world, then animations for the new characters and monsters that lack clips; stop and
check in at 1000 generations spent. Balance at the start: 9730 of 10000 (Tier 3; 270 used since the refill before this
session; resets 2026-12-24). Pause at 8730.

Tiles: seventeen pro sets, 64 px, high top-down, 25 each (`assets/wip/w1/ids.txt`): 425.

Figures, in order: the W1 sites' first (Sarnak, its skeleton and ghost; the minotaur's double-axe state), then the
user's newer figures with no clips. Walk ×8, strike (south first, then the rest: 5 for monsters, 8 for heroes),
death (south); idles last if generations are left.

| Character | Clip | How | Receipt |
|---|---|---|---|
| Sarnak | walk ×8 | template walking-6 added to its south walk's group (7) | 7 |
| | claw strike ×5 (`Strike2`) | v3; the first (`Strike`, a lunge) hunched without a blow: deleted, re-rolled as a sideways sweep | 1 + 1 + 4 |
| | death (south) | v3 | 1 |
| Sarnak skeleton | walk ×8 | template walking-6 (west timed out, not charged, redone) | 8 |
| | claw strike ×5 (`Strike2`) | as the Sarnak's; its last frames trail a cyan smear | 1 + 1 + 4 |
| | death (south, into a heap of bones) | v3 | 1 |
| Sarnak ghost (floating state) | float ×5 | v3 (112 px canvas, 2 a direction); walks and stands | 2 + 8 |
| | claw strike ×5 | v3 | 2 + 8 |
| | death (south, fades into mist) | v3 | 2 |
| Minotaur, double-axe state | walk ×8 | v3 (keeps the axe) | 8 |
| | axe chop ×5 | v3 | 1 + 4 |
| | death (south) | v3 | 1 |
| Goat | walk ×8, attack ×5, dying (south) | quadruped templates | 8 + 5 + 1 |
| Eolambia (120 px) | walk ×8, attack (south) | quadruped templates, 2 batches a direction | 16 + 2 |
| | death (south) | template `dying` came out garbled (magenta eyes, black streaks): deleted; v3 | 2 + 2 |
| Spider Demon | strike ×5 | v3, 108 px canvas; the first barely moved (deleted), the re-roll little better: kept | 2 + 2 + 7 |
| | death | v3 left it standing (as the clockwork spider's did): deleted, none kept | 2 |
| | scuttle ×5 | v3 | 9 |
| Bison | walk ×8, attack ×5, dying (south) | quadruped templates | 8 + 5 + 1 |
| Horse | walk ×8, attack ×5, dying (south) | quadruped templates | 8 + 5 + 1 |
| Glyptodon | walk ×8, attack-right ×5 | bear templates (no attack or dying of its own) | 8 + 5 |
| | death (south) | v3 put prongs on its tail: deleted, none kept (a dead glyptodon is its standing view on its side) | 1 |
| Cyclops | walk ×8 | template walking-6 | 8 |
| | fist hammer ×5 | v3; its east strike sprouts a mallet | 1 + 4 |
| | death (south) | v3 | 1 |
| Eolambia | attack SE, E, NE, N | quadruped template, 2 a direction | 8 |
| Griffon | walk ×8 | no skeleton: v3 (two directions on a larger canvas, 2 each) | 10 |
| | wing-and-talon strike ×5 | v3 | 1 + 5 |
| | death (south) | v3 | 1 |
| Chokidai | walk ×8 | dog template `walk-6-frames` (dogs have no walking-6) | 8 |
| | beak stab ×5 | v3 | 1 + 4 |
| | death (south) | v3 | 1 |
| Troll warrior | walk ×8 | template walking-6 | 8 |
| | overhand fist ×5 | v3 | 1 + 4 |
| | death (south) | v3 | 1 |
| Hag | walk ×8 | template walking-6 | 8 |
| | claw rake ×5 | v3 | 1 + 4 |
| | death (south) | v3 | 1 |
| Clannfear | walk ×8 | no skeleton: v3 | 8 |
| | beak snap ×5 | v3 | 1 + 4 |
| | death (south) | v3 | 1 |
| | (its dark-green state) | not animated: a recolour, which art.yaml `recolor` can give the animated figure | — |
| Aela | walk ×8 | v3 (keeps the bow) | 8 |
| | draw and loose ×8 | v3 | 1 + 7 |
| | death (south) | v3 | 1 |
| Kaladin | walk ×8 | v3 (keeps the spear) | 8 |
| | spear thrust ×8 | v3 | 1 + 7 |
| | death (south) | v3 | 1 |
| Dovahkiin | walk ×8 | template walking-6 | 8 |
| | punches ×8 | v3. East turned to face the viewer mid-punch, and again on a re-roll ("never turning toward the viewer"): deleted, so east plays as west mirrored | 1 + 7 + 1 |
| | death (south) | v3 | 1 |
| Kregon | walk ×8 | v3 (keeps the hammer) | 8 |
| | hammer blow ×8 | v3. N, NE and E turned toward the viewer: re-rolled with the same rider; N and NE came good, E did not and was deleted (plays as W mirrored) | 1 + 7 + 3 |
| | death (south) | v3 | 1 |
| Sorkvild | walk ×8 | template walking-6 | 8 |
| | spell cast ×8 | v3. W flashed pale blue for a frame; the re-roll turned to the viewer: deleted (plays as E mirrored) | 1 + 7 + 1 |
| | death (south) | v3 | 1 |
| Vivec, seated | float ×5 | v3; hovers, so it plays standing too | 1 + 4 |
| | cast ×8 | v3 | 1 + 7 |
| | death (south: drops out of the air) | v3 | 1 |
| Troll knight | walk ×8 | template walking-6 | 8 |
| | armored fist ×5 | v3 | 1 + 4 |
| | death (south) | v3 | 1 |
| Daedroth | walk ×8 | template walking-6 | 8 |
| | claw strike ×5 (`Strike2`) | v3. The first (`Strike`) barely moved: deleted. In the repo, S frames 5-6 and N frames 5-6 are copies of frames 4 and 0 (S 5 was a green smear, N 5-6 turned to the viewer) | 1 + 1 + 4 |
| | death (south, `Death2`) | the first ended crouched on all fours: deleted; re-rolled ("falls flat on its face") | 1 + 1 |
| Guar | walk ×8 | no skeleton: v3 | 8 |
| | head butt ×5 | v3 (more a gaping bite than a butt) | 1 + 4 |
| | death | v3 only sat it down: deleted, none kept | 1 |
| Werewolf | walk ×8 | template walking-6 | 8 |
| | claw rake ×5 | v3 | 1 + 4 |
| | death (south) | v3 | 1 |
| Skorpikis | scuttle ×5 | no skeleton: v3 (104 px canvas, still 1 a direction) | 5 |
| | pincer snap ×5 | v3; faint but kept, as the Spider Demon's | 1 + 4 |
| | death | v3 left it standing: deleted, none kept | 1 |
| Burynai | walk ×8 | template walking-6 | 8 |
| | claw swipe ×5 (`Strike2`) | the first (`Strike`) barely moved: deleted; re-rolled as a swipe across the body | 1 + 1 + 4 |
| | death (south) | v3 | 1 |
| Burynai warrior | walk ×8 | template walking-6 (refused once for want of job slots, not charged) | 8 |
| | claw swipe ×5 (`Strike2`) | as the Burynai's | 1 + 1 + 4 |
| | death (south) | v3 | 1 |
| Black widow, long-legged state | bite (south) | v3 broke up (a red blob, then a purple glow): deleted. Not animated | 1 |
| Gnoll, white state | walk ×8 | template walking-6 | 3 + 5 |
| | punch ×5 | v3 | 1 + 4 |
| | death (south) | v3 | 1 |
| Spear snake | slither ×5 | v3 | 1 + 4 |
| | spear thrust ×5 | v3 | 1 + 4 |
| | death | v3 left it upright: deleted, none kept | 1 |
| Charcia | slither ×5 | v3 | 1 + 4 |
| | axe chop ×5 (`Strike2`) | the first washed the body white: deleted; the re-roll is a fire burst that keeps its colours | 1 + 1 + 4 |
| | death (south: sinks onto its coils) | v3 | 1 |
| Short dragonfolk | walk ×8 | template walking-6 | 8 |
| | claw slash ×5 | v3 | 1 + 4 |
| | death (south) | v3 | 1 |
| Tylo | crawl ×5 | no skeleton: v3 | 5 |
| | bite ×5 | v3 | 1 + 4 |
| | death (south: rolls onto its back) | v3 | 1 |
| Snake person (party) | slither ×5 | v3 (E and N on a 108 px canvas, 2 each) | 1 + 6 |
| | sword slash ×8 | v3 (E, N 2 each). W turned to the viewer: deleted (plays as E mirrored) | 1 + 9 |
| | death | v3 left it upright: deleted, none kept | 1 |
| | | balance 8772 (958 spent: 425 tiles, 533 figures) | |

Paused at 958 spent (the user's check-in at 1000). What v3 taught this round: heroes' side and back strikes drift to
face the viewer (a rider "never turning toward the viewer" fixed two of five), so a bad side is cheaper deleted and
played mirrored; snakes, spiders, the skorpikis and the guar will not lie down, so they keep no death.

Not done, for the user to decide: Krump's and Tevax's unarmed states (for what: a walk without the weapon vanishing,
or fist fighters?); the brown velociraptor (it is the retired `Raptor`); the Skorpikis' pale and the Clannfear's
dark-green states (recolours); the long-legged black widow (v3 broke it); the Nagafen skeleton (large, so costly);
idles for all of the above.

### The second thousand (the user: "Double the budget to 2k spend then reassess")

Also from the user: "Tylo turns bipedal only when southfacing which isn't right--it's a quadraped", and "Cave troll?"
(the cave troll now draws as `troll-warrior`, the troll chieftain as `troll-knight`). Idles are v3, 4 frames plus the
standing view, played ping-pong: heroes 8 directions, monsters 5 (mirrored).

| Figure / asset | What | Notes | Gens |
|---|---|---|---|
| Tylo | south crawl and bite redrawn (v3, from its north view flipped); death (east) | PixelLab's south view stood the quadruped up like a biped. The south.png in the repo is the north view flipped (a re-pull brings the biped back). A south death only wriggled: deleted; the east one rolls it over | 1 + 1 + 1 + 1 |
| Guar, Skorpikis, spear snake, snake person, spider demon | death (south), v3 with an end frame: the figure's own south view laid on its side | every one now topples onto its side (before, v3 left them standing, so they had none) | 1 + 1 + 1 + 1 + 2 |
| Cities (TILES_TO_GET W1 item 7) | Zhomelonga, Muawi, Burbuma, Barjiy, Emagshir from outside: `create_1_direction_object`, 256 px | all kept. Muawi's and Emagshir's water came out transparent: painted under by hand (`assets/wip/w1/cities/README.md`) | 50 |
| Aela, Dovahkiin, Hooded knight, Kaladin, Kregon, Krump, snake person, Sorkvild, Tevax | idle ×8 | Sorkvild's E grew smoke: re-rolled. The Hooded knight's export also holds an older template `Idle` (4 frames, drops the sword and shield facing south); the v3 one is `Idle-8f4ffa66` | 72 + 1 |
| Lizardfolk_Alt2 | idle ×8 | its id (418cefa3) is not in the PixelLab account: refused, not charged | 0 |
| Troll warrior, troll knight, black widow, orc, minotaur (both states), Sarnak, Sarnak skeleton, Burynai, Burynai warrior, Clannfear, cyclops, Daedroth, Chokidai, short dragonfolk | idle ×5 | re-rolled: the Sarnak's S (sprayed blood), the Chokidai's N (reared up at the viewer), the dragonfolk's E (a puff of white breath) | 75 + 3 |
| Gray wolf, lava beetle | idle ×5 | re-rolled: the wolf's N (white specks), the beetle's S (went dark) | 10 + 2 |
| Charcia, Eolambia, glyptodon, gnoll (both states), goat, griffon, grizzly, guar, hag, hill giant, horse, lion, lizardfolk skeleton, mummy lord, Skorpikis, spear snake, spider demon, werewolf, Xalgoz, bison, bear, old man | idle ×5 | Eolambia's side views are 152-160 px (2 a direction). The griffon's and grizzly's tails flicker a pixel or two (kept) | 23 × 5 + 3 |
| Tylo | idle SE, E, NE, N | its S idle is the N idle flipped, made in the repo (a re-pull drops it) | 4 |
| | | balance 8427 (1303 spent this cycle: 958 + 345) | |

Every figure above was re-pulled. The pull overwrote hand patches in five folders, and these were put back from a copy
taken first: the Daedroth's `Strike2` (S, N), the grizzly's `Strike` (S, SW), the Xalgoz's `Strike` (S, SE, N), the black
widow's E `Strike` frame 6 and the Tylo's south view. **Before any re-pull, copy the folder and put changed frames back.**

Left for the user: what was listed above, plus Lizardfolk_Alt2 missing from the account (deleted, or made under another
login?).

The user's answers: "Krump's unarmed state is important to animate as a generic froglok, Tevax can wait"; "Yes to
animating both recolors"; the Nagafen skeleton waits (more figures are planned, and the world tiles come first). The
long-legged widow: asked whether it is wanted at all (nothing uses it).

| Figure | What | Notes | Gens |
|---|---|---|---|
| Froglok (Krump's `No_sword` state; art `froglok-plain`) | leaping punch ×5, walk ×8 (template walking-6), death (south: falls on its belly), idle ×5 | the N punch drew a sparkle by the fist in frame 5: removed in the repo (a re-pull brings it back) | 5 + 8 + 1 + 5 |
| Pale Skorpikis (`skorpikis-pale`) | pincer snap ×5, scuttle ×5, death (south, toward its south view on its side), idle ×5 | its colours do not map one-to-one onto the base's (13% agree), so the base clips could not be recoloured for free | 5 + 5 + 1 + 5 |
| Dark Clannfear (`clannfear-dark`) | jaw snap ×5, walk ×8 (v3), death (south), idle ×5 | good | 5 + 8 + 1 + 5 |
| | | balance 8373 (1357 spent this cycle) | |
| Froglok | waddle ×8 (v3, `Waddle`: now its walk), two-footed hop ×8 (template `two-footed-jump`, `Leap`: played for moves in a fight) | the user: "Frogloks can have an awkward walk-waddle and a two-legged leaping movement". The template drew blades in its hands facing SE, NE, N, NW; one re-roll fixed SE only. Frames 3-5 of N and NE are its frame 0 lifted 3, 7 and 5 px, made in the repo (a re-pull brings the blades back); NW plays NE mirrored. A v3 hop (south) barely left the ground: deleted | 8 + 8 + 4 + 1 |
| | | balance 8352 (1378 spent this cycle) | |
| World art pass (the user: up to 1000 for it) | tiles `redcliff`, `moss`, `grassmoss`, `gslope`, `gledge`, `gsummit`; eleven map objects (grassland props, bones) | ledger in `assets/wip/w1/README.md` | 25 × 6 + 11 |
| | | balance 8191 (1539 spent this cycle; 161 of the art pass's 1000) | |

## Cycle of 2026-11-30: gaps, the user's new figures, the White

The user: spend to ≥ 7000 used this cycle, then check in. Strikes ×5 (S, SE, E, NE, N) for monsters, ×8 for party;
deaths south; walks template walking-6 ×8 unless noted. Idles not made (the figures stand on their rotations).

| Figure (art key) | What | Notes | Gens |
|---|---|---|---|
| Jabiku | walk ×8 | good | 8 |
| Spectre | rake ×5, death | first death barely moved: deleted, `Death2` kept | 5 + 2 |
| Gowra | bite ×5, slither ×5 (`Slither`, now its walk), death | N bite frames 3, 5 had white specks: copied from 2, 4 in the repo | 5 + 5 + 1 |
| Tevax | overhand ×8, death | S frame 6 a magenta smear: frame 0 copied in | 8 + 1 |
| Farmer, old man | punch ×5, death | good | 12 |
| Warrior woman, bear | death | good | 2 |
| Frogfolk ghoul (`frogfolk-ghoul`, `-frenzied`, `-magus`, `-lord`) | walk ×8 each; scratch ×5, death (plain, magus, lord) | the first rake burst into fire: deleted, `Strike2` kept. Frenzied plays the plain ghoul's strike and death. Magus NE strike specks: frames 1-3, 6 copied from 0, 4, 5 | 32 + 1 + 15 + 3 |
| Lizardfolk wight (`lizardfolk-wight`) | walk ×8, scratch ×5, death | first strike flashed white: deleted, `Strike2` kept | 8 + 1 + 5 + 1 |
| Hooded thief (`hooded-thief`) | walk ×8, stab ×5, death | good | 14 |
| Thysgnon (`thysgnon`, party) | walk ×8, staff blow ×8, death | the staff sparks pink on the blow (kept: a mage) | 17 |
| Gargoyle (`stone-gargoyle`) | walk ×8, rake ×5, death | first death stayed standing: re-rolled | 8 + 5 + 2 |
| Ice giant (`ice-giant`, 100 px) | walk ×8, smash ×5, death | side views 2 a direction | 8 + 8 + 1 |
| The White (`the-white`, Vox 168 px) | walk ×5 (v3), bite ×5, death | 3-5 a direction. Death frames 5-6 had ice specks: frame 4 copied in | 20 + 20 + 3 |

Not wired to monsters yet: the new art keys (phase 5 places them).

## Cycle of 2026-12-11: town figures (SPRITES.md group 1)
The user (2026-12-11): make group 1, measure the spend, then rank the rest. New characters allowed for this group
only. Balance 1350 → 1238 (112).

| Figure (`art.yaml`) | Made | Notes | Gens |
|---|---|---|---|
| `barjiy-guard` | v3 64, template walk ×8, v3 walk W | template lost the spear going W: v3 W copied into `Walk/west` by hand | 2 + 8 + 1 |
| `iitanii-militia` | v3 64, template walk ×8, v3 walk S, E, W | template lost the halberd S, E, W; v3 kept it S, W (copied in), not E (left out of `walks`) | 2 + 8 + 3 |
| `crown-ring-knight` | v3 64, template walk ×8 | shield gone S, SE: left out of `walks` | 2 + 8 |
| `hegemony-elf`, `dragonborn-factor`, `dragonborn-agent` | v3 64, template walk ×8 | good | 10 each |
| `host-knight`, `dragonborn-priest`, `lantern-brother` | v3 64, v3 walk ×8 | held things kept | 10 each |
| `shefewule-ice` | v3 64 | standing only (frozen) | 2 |
| `duelist` | v3 64, v3 walk ×8, thrust ×5, death | walk S/SE flourishes the rapier | 2 + 8 + 5 + 1 |

Yield: 11 of 11 characters kept first try. Lessons: a figure holding a weapon gets a v3 walk (same price as template at
64 px: 1 a direction); template walks for empty hands. v3 frames come on 84-92 px canvases: the engine centres them,
no crop. A bad walk direction left out of `walks` plays its mirror twin or one step off (free).
Per figure: 10 (character 2 + walk 8); a fighter +6 (strike ×5, death).
Re-pull loses: `Barjiy_Guard` Walk/west, `Iitanii_Militia` Walk/south, west (copied from WalkFix).

### Rows 1-2 (the user, 2026-12-11: townsfolk variants, recurring dungeon monsters)
Balance 1238 → 1092 (146).

| Figure (`art.yaml`) | Made | Notes | Gens |
|---|---|---|---|
| `townsman`, `townswoman`, `old-woman`, `innkeeper`, `smith`, `stall-keeper` | v3 64, v3 walk ×8 | held things kept | 10 each |
| `city-dead` | v3 64, walk ×5, rake ×5, death | strike S f1-2, N f0-2 magic flashes: clean frames copied in (a re-pull loses it) | 13 |
| `unslept`, `dried-keeper` | v3 64, walk ×5, strike ×5, death | good | 13 each |
| `ice-goblin` | v3 48, walk ×5, spear thrust ×5, death | good | 13 |
| `frost-beast` | Pro Flash 64 (dog body), walk ×5, bite ×5, death | reads as a white hound | 6 + 11 |
| `salt-crab` | Pro Flash 64 (custom body), walk ×5, pinch ×5, death | death never fell: not wired | 6 + 11 |

Yield: 12 of 12 characters kept first try; 1 of 6 deaths unused; 1 strike patched. Monsters with 5 walk directions
(the west side mirrors) cost 13 with a strike and death; Pro Flash bodies (quadruped, custom) 17.

### Dried keeper remade (the user, 2026-12-11)
First cut off at the knees in every frame (missed on review). v3 64 again with "full body, head to feet" and robes "to
the shins": fits (box [6, 1, 58, 64]). Character 2, walk ×5, strike ×5, death: 13. Old character left on PixelLab.
Lesson: check the rotation bbox for a bottom edge row before animating (`bestiary` edge scan).

## Vox Machina book sprites (the user, 2026-12-30)
Not game art, not in `art.yaml`. 8 characters, standing only, 75 generations: `assets/voxmachina/README.md`.

## Ogre (the user, 2026-12-30: "animate this ogre sprite for use in the game", and for the book's scenes)
The user's figure (`Ogre`, 80 px). All 8 directions, no mirrors: the maul stays in the right hand. Balance 8590 → 8564 (26).

| Clip | How | Notes | Gens |
|---|---|---|---|
| `Strike` ×8 | v3, 6 frames | N grew a gold mace, W ended behind the neck, NE and NW never landed: re-rolled with `direction_prompts` (where the club goes in the picture). By hand: SW frame 5 dust, NW frame 6 handle | 8 + 4 |
| `Gait` ×8 | `template_action: walking` (pixminimax, 8 frames) | both legs step, maul kept; a few tusk-coloured specks mended by hand | 8 |
| v3 walk S, E | v3, 6 frames | S stepped with one leg only: deleted | 2 |
| `Death` S | v3, 8 frames | good | 2 |
| `Hurt` W | v3, 6 frames | book scene 1.22; the game has no hurt clip | 1 |
| `Breathe` ×8 | v3 S flashed red eyes: replaced by the standing views with belly and up raised 1 px, made by hand | free after the first | 1 |

Hand fixes saved back to PixelLab (`save_to_asset`): a re-pull keeps them.
Lesson: `template_action: walking` beats a v3 walk for a figure holding something at 80 px, same price (1 a direction).

## Beren's companions (the user, 2026-12-30: "I'd like those three animated & added as selectable at the start")
Kalazar Kavachi, Ishicktisha, Krishina: the user's figures, 64 px. Balance 8563 → 8501 (62).

| Figure | Clips | Re-rolled | Gens |
|---|---|---|---|
| Kalazar | `Gait` ×8, `Strike` ×8, `Death` S | N strike twice (his N view had no sword, so the tail became one: the sword was added to the N view by hand, then N walk and strike redone) | 20 |
| Ishicktisha | `Slither` ×8 (pixminimax, 8 frames), `Strike` ×8 (NW not used), `Collapse` S | E and SW strike (white and green flashes); the first death | 20 |
| Krishina | `Glide` ×8 (pixminimax), `Strike` ×8, `Collapse` S | v3 slither S, E (the tail hardly moved); N and SW strike; the first death | 22 |

By hand, saved back: flashes and loose specks, doubled blades, Ishicktisha's eyes shut in death. Idles: `tools/breathe.py`, free, not on PixelLab: run it again after a re-pull.
Lessons: a snake's slither is pixminimax with a written loop, not v3. A death drawn toward the standing view laid on its side looks like just that: ask for a collapse onto its own coils.
"No flash, no sparks" helps but does not stop them. A view that hides the weapon gets one invented: put it in the view first.

## Krishina's beasts (the user, 2026-12-30: "able to call her winged tiger companion (Stripe) ... and her peregrine falcon")
The user's figures, 64 px, 5 directions (the west side mirrors). Balance 8481 → 8460 (21).

| Figure | Clips | Notes | Gens |
|---|---|---|---|
| Stripe | `Walk` ×5, `Strike` ×5, `Collapse` S | `template_action: walking` lost the folded wings S, SE, N: pixminimax with the wings written in; S as 16 frames, 8 kept. Sparks and dust off, eyes shut in death: by hand | 16 |
| Peregrine | `Fly` ×5 | pixminimax, 16 frames from the perched view: the wingbeat settles by frame 5 and repeats, so 5 frames a direction make the loop | 5 |

Lesson: for a loop that starts from another pose, buy 16 frames and cut one cycle out of the end.
