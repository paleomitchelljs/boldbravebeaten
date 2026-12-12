# art/: what the game draws

Everything here is loaded by the game as it stands; the Pages build publishes this folder as is. Raw packs, ideas and
work in progress go in `assets/` (the scratch pad), never here. The art to-do list is in `docs/world/HANDOFF.md` ("Art and maps") and `docs/world/ART.md`.

| Folder | What | Read by | Source and licence | In git |
|---|---|---|---|---|
| `characters/pixelcrawler/` | Party figures, foes and the fallback for every creature: `<kind>_idle.png` (4 frames of 32 px), `<kind>_run.png` (6 frames of 64 px) | `src/ui/game/sprites.js` | Pixel Crawler (Anokolisa, free): use in any project, no resale of the art itself (`PIXEL-CRAWLER-TERMS.txt`) | yes |
| `archive/creatures/` | Retired 2026-12-11 (style clashes with PixelLab): pre-PixelLab creature sheets, `<key>-<anim>.png`, two frames side by side; entries in `archive/creatures.yaml`. Reference for PixelLab generations | not read | Not recorded: **licence to confirm** | no (git-ignored) |
| `characters/pixellab/` | 8-direction characters made in PixelLab, one folder per export as PixelLab writes it (IDs and what each still needs: `characters/pixellab/README.md`) (idle rotations at `size` px (64, or larger for big creatures); walks by direction, on a canvas 16–32 px larger that the reader crops; `walkFrames`, `walks`, `rotations`, `recolor` in `art.yaml`). The raptor's east and west views were extended by hand onto a 96-px canvas (tail redrawn). The user exports these into `assets/` or here; Claude only wires them up | `sprites.js` through `data/art.yaml` (`type: pixellab`) | PixelLab output: the maker owns it and may distribute it (PixelLab terms 3.3; not to be used to train other models) | yes |
| `worldtiles/` | Dungeon tiles and props, 16-px cells: `tiles`, `props`, `furniture`, `esoteric` (Pixel Crawler); `chest`, `objects`, `gold`, `stairs`, `stairs_down`, `spikes`, `plate` (Cute Fantasy Dungeons) | `src/ui/game/mapview.js`, `tilemap.js` | Pixel Crawler (as above); Cute Fantasy is paid and may not be redistributed, even modified | Pixel Crawler yes; Cute Fantasy no |
| `worldtiles/temple/` | The temple's tilesets, 64-px PixelLab: the court's sheets `court-wall` (a 25-tile cliff set, row 8 its tops), `court-loam`, `court-paving`, the plain `court-grass` square, pieces `court-decor`, props `court-props`; the wall top's `walltop-wall` and `walltop-paving`; the labyrinth's `maze-wall`, `maze-floor`, `maze-decor`; the doorways `temple-doors`; the pyramid's tiers `pyramid-tier1`..`4` (cliff sets, built by a script) and `pyramid-props` (stairs, altar); the sewers' `sewer-wall`, `sewer-water`, `sewer-deck`, `sewer-shallows`, `sewer-decor`, `sewer-props` (built by a script); the ritual chamber's `ritual-wall`, `ritual-pool`, `ritual-shallows`, `ritual-props` (built by a script); the palace's `palace-wall`, `palace-dais`, `palace-props` (prompts in `assets/wip/temple-court/`, `temple-maze/`, `temple-doors/`, `temple-pyramid/`, `temple-sewer/`, `temple-ritual/` and `temple-palace/`) | `tilemap.js` through `data/tilesets.yaml` | PixelLab output, as above | yes |
| `items/` | Item icons (none yet) | — | — | — |
| `effects/` | Spell bolts and flashes: `<Colour> Effect and Bullet 16x16.png` | `mapview.js` (`FX_SHEET`) | Not recorded: **licence to confirm** | no (git-ignored) |

What isn't in git isn't on the published site: there the map draws the Pixel Crawler figure for every creature, plain
bolts for spells, and nothing for the Cute Fantasy props. `.gitignore` lists each such file or folder; once a licence is
confirmed, delete its line and commit the files.

Adding art: process it in `assets/wip/`, then put the finished sheet in the matching folder here, name it the way the
reader expects (above), add it to `data/art.yaml` if it is creature art, and record its source in this table.
