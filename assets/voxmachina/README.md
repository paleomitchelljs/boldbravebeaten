# Vox Machina book characters

**This repo is public. Characters only (the user, 2026-12-30): no scenes, no book text, no briefs.** Those live in the
user's own book folder (local; the path is in auto-memory), whose scripts read the characters from here.

Fan art for the user's short books, not game art: nothing here is in `data/art.yaml`, and the game must not use it. PixelLab
tags: `voxmachina`, `book-art`, `not-game`; the kept try is `keeper`, the others `spare`.

- `sprites/<Name>/Idle/rotations/<direction>.png`: 8 standing views, clear background. `lineup.png`, `views.png`: all of them.
- `cast.json`: prompts, sizes, cap; `height_ft` and `stand_px` (his standing height drawn), `must` (words every later prompt for him has to hold). `ids.json`: every try, its cost, which is kept.
- `node assets/voxmachina/make.js launch NAME... | status | keep NAME=TRY... | spent` (refuses past the cap).
- `node tools/pixellab-pull.js --dir=assets/voxmachina/sprites [NAME]`; `python3 assets/voxmachina/sheet.py OUTDIR`.

## Rulings (the user, 2026-12-30)
- Budget: 100 generations, base characters only. The user looks before any gear variant.
- One shared scale, 128 px the largest (Grog). About 14.2 px to the foot.
- Few poses: standing only. Animal shapes later.
- Grog is a happy warrior: open face, raised round brows, a grin. Severe only in a rage. His five front and side views repainted by hand (0 generations), saved back to PixelLab.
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

## Prompt lessons
- "Stained" gloves put rust spots all over the coat. "White hair" alone ages a face: give the age and "youthful smooth face".
- "Sack" draws a round money bag, "rifle bag" a bare gun. A "thin straight bundle wrapped in canvas" works.
- "Hood down" swallows long hair: say the hair spills over the outside of the cloak.
- Faces at 48 px scowl whatever the words. Scanlan's smile and Pike's symbol do not read at this scale.
