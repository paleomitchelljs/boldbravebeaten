# Vox Machina book sprites

Fan art for the user's short books, not game art: nothing here is in `data/art.yaml`, and the game must not use it. PixelLab
tags: `voxmachina`, `book-art`, `not-game`; the kept try is `keeper`, the others `spare`.

- `sprites/<Name>/Idle/rotations/<direction>.png`: 8 standing views, clear background. `lineup.png`, `views.png`: all of them.
- `cast.json`: prompts, sizes, cap. `ids.json`: every try, its cost, which is kept.
- `node assets/voxmachina/make.js launch NAME... | status | keep NAME=TRY... | spent` (refuses past the cap).
- `node tools/pixellab-pull.js --dir=assets/voxmachina/sprites [NAME]`; `python3 assets/voxmachina/sheet.py OUTDIR`.

## Rulings (the user, 2026-12-30)
- Budget: 100 generations, base characters only. The user looks before any gear variant.
- One shared scale, 128 px the largest (Grog). About 14.2 px to the foot.
- Few poses: standing only. Animal shapes later.
- Look: the write-up's game and wiki facts hold; its "my choice" lines may bend toward early fan art.

## Made
View high top-down (most of the game's figures). v3, but Trinket: Pro Flash, bear body, `style-anchor.png` (80 px of Keyleth) for its shading.

| Who | Canvas | Drawn (south) | Tries | Kept | Gens |
|---|---|---|---|---|---|
| Grog | 128 | 120 | 3 | 3 | 9 |
| Keyleth | 96 | 93 with antlers | 1 | 1 | 3 |
| Percy | 88 | 86 | 7 | 7 | 14 |
| Vax | 88 | 83 | 5 | 4 | 10 |
| Vex | 84 | 81 | 3 | 2 | 6 |
| Trinket | 80 | 56 (60 side on) | 2 | 2 | 13 |
| Scanlan | 48 | 46 | 6 | 6 | 11 |
| Pike | 48 | 44 | 5 | 4 | 10 |

75 of the 100, and Scanlan's sixth try (1, on the scenes' budget): clean-shaven, black hair, purple vest (the user's guide picture,
described in words, never uploaded). It was drawn large once, shrunk to 46 px and given to `create_character` v3 as its front view
(`ref` in `cast.json`): 1 generation for all 8 views, not 2-3. Vex's bow tip closed by hand in E and NE (saved back to PixelLab, so a re-pull keeps it).

## Scenes: Book 1 trial (2026-12-30)
The user: best drafts of as many scenes as possible for the fewest generations, up to 100. First drafts of all 27: 39. The user's
first look, redone: 16. **55** in all (2 a scene; 8655 to 8600). `scenes/art/<number>.png` (print size), `scenes/contact.jpg` (all of them).

| What | Gens | Got |
|---|---|---|
| Backdrops, one per place | 10 | gate, city, street, tavern, tavern close, study, pits, quarry edge, quarry, smashed wall |
| Props sheet | 1 | |
| Naga | 3 | alive; dead in a heap; its last raised head hung limp |
| Extras (`extras.py`) | 5 | three sheets of plain dwarves; a hill-giant ogre in 3 poses (replaced 2026-12-30, below); low-res bear and eagle |
| Scanlan without the beard | 3 | big front view, 12 small poses on one sheet, 8 standing views |
| Hero poses (`edit_image_pixen` on a grid of our own sprites) | 5 | 2 to 6 poses each |
| Close-up heroes (the same, on doubled sprites) | 6 | |
| Repairs | 5 | sack, flowery barrel, lightning arrow, limp naga heads, goblin in a shirt |
| Dropped | 17 | caricature dwarves and ogres, bearded Scanlan, dwarves made from the game's townspeople, three dead nagas that looked asleep or alive |

- `scenes/jobs.json` prompts, `made.json` ids, `raw/` what came back. `node assets/voxmachina/scenes/gen.js run NAME... | fetch NAME... | spent`.
### Rulings (the user, 2026-12-30)
- Vox Machina and the big bosses carry the most detail; nobody else is finer than they are. Dwarves, guards, ogres, Keyleth's animals:
  low resolution, plain calm faces, no caricature, few generations.
- Ogres are the game's ogre: the user's own figure, `art/characters/pixellab/Ogre` (the hill giant didn't fit). 1.19 its death (frame 5), 1.20 its smash (S, 3), 1.22 its stagger
  (`Hurt` W, 6); its clips are on the game's ledger, not this budget. The game's townspeople are not a base for anyone.
- A dead body has a real death pose (collapsed) or is left out: never a standing sprite turned on its side.
- Scanlan has no beard.

### Build
- `scenes/build.sh`: `cut.py` (sheets into pieces, hand repairs), `extras.py` (everyone but the heroes), `naga_dead.py`, then `scenes.py` (one function a scene), a few seconds. `sheet.py`: the contact sheet.
- One pixel grid a scene: in a close-up the heroes, extras, props and backdrop are all doubled (`X`, `coarse`, `close=True`).
- Free: shrinking a big figure to the shared scale, dyeing dwarves' hair and tunics, fog, lightning, glow, shadows, the game's goblins.

Drafts short of their brief: 1.00 (Grog's axe low, not shouldered), 1.02 (Grog stands straight, not leaning in), 1.10 (Trinket sits calm), 1.15 (one pit, not three), 1.18 (backs to us, weapons not raised), 1.22 (Vax lunges,
does not spin), 1.24 (not seen from high up). A pose each: 1 generation, two or three to a sheet.

Lessons: "tiny two-dot eyes, no mouth visible, no expression, almost no texture" gives plain extras; ask for "dwarves" alone and
they come back finer than the heroes and mugging. "Dead" draws a sleeping or live snake: shut the eyes by hand. One idea per edit; ask for limp heads and it may add a man under them. An open hand must be asked for, or a pat is a punch.
A thing must already touch in the input picture: the edit does not move it. Save full colour: 256 colours turn Scanlan's purple grey.

## Prompt lessons
- "Stained" gloves put rust spots all over the coat. "White hair" alone ages a face: give the age and "youthful smooth face".
- "Sack" draws a round money bag, "rifle bag" a bare gun. A "thin straight bundle wrapped in canvas" works.
- "Hood down" swallows long hair: say the hair spills over the outside of the cloak.
- Faces at 48 px scowl whatever the words. Scanlan's smile and Pike's symbol do not read at this scale.

## Next: gear variants (needs a budget)
Two ways, untried: `create_character_state` (redraws all 8 views; 10 at 48 px, 25 for Grog, 15-25 between), or
`edit_image_pixen` on the south view (1), then `create_character` v3 with it as reference (1-2), which redraws the other views.

| Who | Variants (book) |
|---|---|
| Vex | silver bracers (8); bracers and black studded leather (9-12) |
| Vax | black studded leather (3-5); one bare, bandaged foot (7-10) |
| Percy | plain helmet and goggles (4) |
| Scanlan | slim golden short sword at the hip (7-12) |
| Grog | glowing cooking-pot helmet (4); black iron warhammer (5-8); acid-burned, stretched studded vest (5-6); thin scars (9); greatsword on the back (10); and a gold and bronze javelin (11-12) |
| Pike | cracked holy symbol (8-12): too small to see at 48 px; a hand on the symbol, or a close-up |

Later: Keyleth's animals (bear, eagle, rhino, tiger, scorpion, boulder giant, shark, pterodactyl; all green-eyed); Trinket as a
mouse and a kitten.
