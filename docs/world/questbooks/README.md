# Quest booklets (trial, the user 2026-12-10)
Quest review as a picture book: default party (Beren, Lorc, Cyrus, Jabiku), one in-game picture and about a third of a
page of text per page, told for a 10-year-old. Party dialogue loose to absent. NPC lines quoted or trimmed from
`data/npcs.yaml`; places and fights from `data/places.yaml`.

| Booklet | Quests | Places |
|---|---|---|
| `cellars.tex` | `smuggler_cellar` | Karvar (bz_8_8), `mill_cellars`, `karvar_shrines`, `karvar_breach` |
| `den.tex` | `packmother_asks` | warrens (bz_7_10), `hr_den` |
| `debt.tex` | `quarry_break`, `the_debt` | orc valley (bz_7_9), `orc_mines`, `orc_castle` |

Build: `tools/questbook.sh` (shots into `img/`, then `latexmk -pdf`). Shared look: `questbook.sty` (160 × 210 mm).
Pictures: `tools/shot.sh` at a square, fog off, cropped 4:3 round the party; fights are the battle screen's map.

## Drift found while writing (story vs data)
- `cellars`: Corvin's line calls Irit Malo "his"; the booklet follows.
- `den`: Iirajou's fight is the walkthrough's key fight; the list (`l`) sits beside her, so the sneak route skips her.
- `debt`: `debt_gate_paid` stands the Camp's gate guards down (peaceFlags), so paying at the Debt-Gate is the way in.
- `debt`: the pen-sergeant's key is not needed when Umezi's signal is given; the fight is optional (booklet keeps it).
