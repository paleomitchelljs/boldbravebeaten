# EQ dungeons (2026-12-17)
Plan and mapping: `docs/world/EQ-DUNGEONS.md`. PixelLab pro, 64 px, high top-down, basic shading, palettes from the
EQ synopses (`tools/eqsynopsis.py sol|guk|kaesora|veksar|cazic|mist` → `assets/wip/eqbiome/<z>.json`).

| File | What |
|---|---|
| `ids.txt` | Tile sets: `<z>_water`/`<z>_floor` (floor over its lower ground, 16 tiles, transition 0.25 or 0), `<z>_wall` (transition 1.0, chained on the floor's base). 25 each |
| `objects/ids.txt` | Map objects (`create_map_object`, selective outline, basic shading; faces `_f_` side view). `objects/rejected/` first tries |
| `fetch.sh` | Pull sheets and objects |
| `build.py` | → `art/worldtiles/eq/`: walls (lower ground cut, tops toned), floors, plain and shallows tiles, muted prop sheets, cliff lists |
| `tilesets.py` | → `data/tilesets.yaml` `eq_guk`, `eq_vek`, `eq_kae`, `eq_mist`, `eq_caz` (between markers) |
| `solgrade.py` | `ember`/`cinder` sheets regraded to Sol's palette → `art/worldtiles/eq/sol/` (`eq_sol`) |
| `maps/<place>.py` | `tools/eqmap.py` specs: trace or hand-lay, letters, props |
| `square.sh` | `tools/squarewalls.js` written back (after eqmap) |

Prompts: in the job metadata (`sheets/*.meta.json`) and the session log; floors "… low contrast", walls "tall … wall face of …".
Weak: `mist_fern` (black blob, dropped); first `guk_idol`, `guk_deadfrog`, `caz_monument` read as cartoons (re-rolled).
