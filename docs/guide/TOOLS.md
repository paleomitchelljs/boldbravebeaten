# Tools

## Checks
- `node --test`: ~2 min (2026-12-19). Not beside sims. Heap: `NODE_OPTIONS=--max-old-space-size=8192`.
- `node tools/validate.js`.
- `node tools/voices.js [--all | --who ids | --crd3 dir]`: how people talk, counted (`docs/world/VOICES.md`); last lines: how far peoples can be told apart.
- `node tools/flags.js [--all|--json]`: flag audit. Read-never-set fails (test `tests/flags.test.js`); set-never-read are hooks.
- After map changes: `node tools/pace.js` (dungeon area ≈ one day), `tools/walls.js`, `tools/diagonals.js`,
  `tools/joins.js`.

## Look
- Serve (`python3 -m http.server`): `index.html` game, `gm.html` GM table, `art.html`, `bench.html`.
- Editors: `node tools/editor.js [--port 8790] [--no-open]` opens `editor.html` in Chrome (127.0.0.1). Map: an overworld cell or a dungeon in the game's renderer; paint, rect, fill, pick, erase decor, new decor, legend letters; saves the place's `map` and `legend` (an outdoors place joins the layout's `keep`). Characters: NPCs, townsfolk, foes, monsters, heroes, recruits: sprite, fields, the body built at a level; saves changed fields only (`src/data/yamledit.js`). Review with `git diff`.
- `node tools/bundle.js`: `data/bundle.js` for opening from disk.
- `tools/shot.sh out.png "<js>"`: headless Chrome (runs the js once the content is in). Cloud: `node tools/shot-pw.js out.png "<js>"` (`SIZE=w,h`).
- `node tools/questguide.js [out.tex]`: the dialogue and quest guide (default `notes/questguide/guide.tex`, local): every quest traced through its flags to its people, places, journeys, fights and items; quest links; all dialogue; places; items; flag index. Build: `lualatex guide.tex` twice (in `/Library/TeX/texbin`).
- `tools/questbook.sh [pdf | shots names...]`: quest booklets (`notes/questbooks/`, local): shots, crop (`tools/questcrop.py`), `latexmk`. TeX in `/Library/TeX/texbin`.

## World
- `node tools/worldgen.js assets/world/w1-layout.yaml [--preview out.ppm] [--json out.json]` -> `data/outdoors.yaml`,
  `assets/world/w1-gaps.md`. Method: `docs/world/METHOD.md`.
- `python3 tools/terrace.py [name...]`: cliff sheets (`w1/cliff/*.png`), each a PixelLab set of its own rock, topped with its ground's fill; the cenote's rim (`cenote`, `cenote-cut`) topped with limestone. After any fill change.
- `python3 tools/cleanedge.py assets/wip/rev/edges.json [name...]`: a ground's `clean` sheet (`w1/edge/*.png`): its fill cut to an outline, clear outside, so any two dry grounds meet.
- `python3 tools/cutrim.py CUT.png OUT.png green|tan|lime [depth]`: a cliff set's cut sheet without the fringe of its old ground, for `alwaysCut`.
- `node tools/worldgen.js ... --census`: which plan grounds the squares take, and what is left on region letters.
- `python3 tools/decorsheet.py`: `assets/wip/rev/decor.json` -> `w1/ov/things.png` and those grounds' `decor` in `data/tilesets.yaml`.
- `node tools/seams.js`: ground pairs with no sheet, letters whose ground the tileset lacks, grounds a view (`validate.js` warns on the first two). `node tools/walls.js` (0 wanted), `joins.js` (dungeons not 0).
- `tools/bigshot.sh PLACE X Y OUT.png [COLS ROWS]`: a wide in-game view (default 45×31 squares), cropped to the map. `BUDGET=ms` on `tools/shot.sh` for big windows.
- `~/.venvs/worldsim/bin/python tools/w1plan.py`: region plan types per cell (bible GIS, local) -> `assets/world/w1-plan.csv`; then worldgen.
- `node tools/worldpage.js w.json out.html`: the world preview page (`--json` of worldgen; reference
  `notes/bible/gis/preview-ref.json`, local; register from `OVERWORLD.md`). Template `tools/worldpage.html`.
- `python3 tools/w1cells.py` -> `assets/world/w1-cells.csv` (needs `docs/reference_world/`, local).
- `node tools/citygen.js`: `assets/world/cities.yaml` -> `data/cities.yaml`, `data/citizens.yaml`. A role's `sprite` may be a list (each head takes the next).
- EQ dungeons (`docs/world/EQ-DUNGEONS.md`): `tools/eqtrace.py` (layout map → rows), `tools/eqmap.py SPEC` (a place's map from a spec in `assets/wip/eqdungeons/maps/`), `assets/wip/eqdungeons/square.sh PLACE...` (squarewalls written back; after eqmap), `node tools/legendlist.js PLACE...`, `tools/zonebook-shots.sh DIR place:letter...` and `node tools/zonebook.js notes/zonebook/book.js DIR out.html` (the zone book).
- `node tools/bestiary.js notes/bestiary.html`: the bestiary page (local copy in `notes/`) (every art key, who wears it, where; SPRITES.md wanted rows and stock figures with a "?"). Republish to its link (HANDOFF.md).
- After editing `assets/world/cities.yaml`: `node tools/citygen.js` (`--only TOWN` limits the picture lists; every town's data is written, since names shift), `buildings.py` per
  town (`for t in moelra muulautlu edhavab insoma ixiumu sozhozengo zhomelonga iitanii isdi; do ~/.venvs/worldsim/bin/python
  tools/buildings.py assets/wip/cities/$t-buildings.json; done`), worldgen, `node tools/bundle.js`.
- `grade.py` lists and stops unless `--go`/`--only`/`--baseline`; `plaingrounds.py` writes changed sheets as `.new.png` unless `--force` (F9: the committed sheets are post-grade; nothing reproduces them).
- `node tools/sitegaps.js [--min 4]`: town stamps in `w1-layout.yaml` closer than `--min` squares edge to edge.
- `python3 tools/buildings.py`: building kits -> `art/towns/<city>/`. A type with `pictures:` is a whole PixelLab picture instead (`tools/housepic.py`: its door brought to about 50 x 76 px by repeating plain rows and planks, or one of `doors:` set in; `python3 tools/housepic.py PREVIEW.png` shows all). A kit with a `wallset` has its walls, corners, towers, gate arch and keep cut from one cliff set (`tools/wallcut.py SHEET PREVIEW.png`; `wallgain` lightens it; `pyr_*` pieces make a stepped pyramid).
- `node tools/pixellab.js TOOL '{json}'`: one PixelLab call over HTTP (cloud sessions; `PIXELLAB.md`).
- `node tools/pxsets.js import|launch|fetch|status DIR`: PixelLab sets and objects from `DIR/sets.json`, never past its `stop`; object packs are selected and saved to `DIR/decor/`. `tools/pxgrid.py`: a tiles-pro zip as one sheet.
- Python with Pillow: `~/.venvs/worldsim/bin/python` (Homebrew `python3` has none).
- `tools/w1sheet.py raw.png out.png`: a PixelLab top-down sheet (with its `.meta.json`) in the `w1` look: chained
  grounds swapped to w1's toned tiles (`assets/world/w1-grounds.json`), the rest graded; writes the `-cut` sheet.
- Art pass: `tools/artshots.sh <round> [views]` (cloud: `node tools/artshots-pw.js <round> [views | place:x,y | town:Name]`, 68 views in 75 s; `town:` stitches a whole site) (the fixed views of `assets/wip/artpass/spots.txt`), `tools/artsheet.py out.png before r1 ...` (side by side), `tools/earthgrade.py` (the muted grade; `--undo`), `tools/repave.py` (paving setts), `tools/plainswap.py` (a re-rolled `plain/` sheet's grass back to plain), `tools/ovsheet.py` and `tools/reground.py` (ground overhaul: ART.md). `--hour=HH:MM` on artshots (fog on). `assets/wip/overhaul/style.py ... --ref shore|flat|cliff` (style images; `--refs` rebuilds), `tools/testshore.py SHEET` (QA blob map), `tools/plainvar.py SHEET CAND[:i]...` (plain variants; `--dry`, `--upper=N`), `tools/fetchtiles.sh JOB DIR` (a tiles-pro job), `node tools/needles.js` (one-wide cliffs and land, G3). EQ biome pass: `tools/eqsynopsis.py [biome]` (zone synopses → palettes, textures, objects), `tools/eqswatch.py NAME zone:tex_NN "HEX ..."` (style image), `tools/rehue.py OLD NEW sheets --hue=LO,HI` (leftover old pixels by hue), `tools/relift.py TILE sheets --gain=G | --to=HEX,... [--keep]` (one colour map over a ground's sheets; `--keep` takes the ramp's hue at each colour's own luminance; TILE is rewritten: use a copy), `tools/eqramp.py TEXTURE [--n=7 --match=TILE --lift --sat]` (a luminance ramp from an EQ texture for `--to`), `tools/rimstrip.py CUT... --sat=S | --lower [--lowerat=X,Y]` (a cut sheet's baked rim and leftover ground to transparent), `tools/cutclean.py CUT... [--edges]` (after rimstrip: pinholes filled from the uncut sheet, specks cleared), `tools/degreen.py sheets [--hue --to --sat --gain]` (greens of a rock set to grey-brown), `tools/rockfill.py TILE OUT DECOR rects` (a seamless rugged fill from decor pieces; then `reground.py`), `tools/rimfix.py FILL sheets --hue=LO,HI --sat=S` (a new set's baked rim to the lower ground's colours; ZONES.md), `assets/wip/zones/objects/pack.py` (zone props: mute, pack to `zone-props.png`), `tools/bldgrade.py [--undo]` (town buildings toward the ground's look; originals in `assets/wip/bldgrade/orig/`).
- Art plan (`docs/world/ART-PLAN.md`): `node tools/artbuild.js [--check] [--only TEXT]` (derived art from
  `assets/world/artbuild.yaml`: the w1 cut sheets by `tools/purecut.py`, ground-pure; run after changing an uncut
  sheet), `node tools/artqa.js [place...] [--json out]` (~2 min: cut corners by pair, grounds a view, small patches,
  necks, stumps, fractional prop scales), `~/.venvs/worldsim/bin/python -I tools/palette.py build|map|stats` (master
  palette `assets/world/palette.json`; `map` makes a pilot copy), `assets/wip/artplan/shoot.sh ROUND [views]`
  (wide views, `PRE='js'` for flags), `sheet.py r0 r1 ...` (side by side). Headless Chrome: three shots at a time at most; a wide view
  that times out is its fake clock, not the game (2026-12-27). Old in-place tools (grade, earthgrade, relift, rehue, rimfix, rimstrip, cutclean, degreen) stay for
  history; new steps go in `artbuild`.
- Art helpers: `tools/seatint.py CUT OUT` (the sea's tint sheet over the moving lake water, from a cut sheet; `--soft OUT`: a stepped tint a whole square wide, for the sea, shoals and reeds), `tools/wallsheet.py` (city wall sheets), `tools/cutsheet.py`, `plaingrounds.py`, `grade.py`, `reground.py`, `squarewalls.js`, `labyrinth.js`,
  `pixellab-pull.js`.
- `node tools/pixellab-pull.js [--dir=FOLDER] [Name...]`: PixelLab characters (default `art/characters/pixellab/`; `--dir=assets/voxmachina/sprites` the book sprites). `node assets/voxmachina/make.js`: that set's launcher.
- `~/.venvs/worldsim/bin/python tools/breathe.py FOLDER:ROW...`: a breathing idle ×8 from a figure's standing views, free (ROW: its belt).

## Sims (results to `sim/FINDINGS.md`; tuning party = 3)
- `node tools/tiers.js` (M per monster; `--enc place/id`).
- `node sim/crawl.js <place>` (`--set path=value`, `--campaign`, `--metrics`).
- `node sim/components.js <place>…` (`--n`): foes' spell-component drops a clear, preps bought.
- `node sim/casters.js` (`--n`, `--levels`, `--casters`): casters against each fighter archetype, and in a pair.
- `node tools/encounters.js --n 300` (~7 min).
- `node sim/arena.js --n N --level L --keys light/archery,unarmored/mage --out dir` (matchups.csv); `node sim/arena-inspect.js a b open seed --level L` (one fight).
- `sim/`: duels, styles, swarm, spiral, arena, gauntlet, run, feats (`--attrs`, `--skills`, `--level`), partysize,
  aicheck, sweep, locations, party-arena, probe-blows, probe-defence.
- `World.grantXP` raises level, not power.

## Git
- Repo in Dropbox: two pack files evicted 2026-11; git warns "far too short to be a packfile". Fix: `.git` available
  offline (or move repo), then `git gc`.
- Repo public; Pages builds `main`. Check art licences (`art/README.md`, `assets/README.md`).
