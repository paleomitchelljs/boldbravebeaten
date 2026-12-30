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
| Scanlan | 48 | 44 | 5 | 4 | 10 |
| Pike | 48 | 44 | 5 | 4 | 10 |

75 in all; 25 left of the 100. Vex's bow tip closed by hand in E and NE (saved back to PixelLab, so a re-pull keeps it).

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
