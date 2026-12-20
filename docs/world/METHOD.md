# W1 outdoors: how the open world is made

Rewritten 2026-11-30 (PLAN 3.9). History: `git log -- docs/world/METHOD.md`.

## Inputs
| File | What |
|---|---|
| `assets/world/w1-cells.csv` | Reference world's 0.5° cells over W1 (`tools/w1cells.py`): land, elevation, biome, Strahler order, lakes, swamp, relief, aridity, temperature. |
| `assets/world/w1-plan.csv` | Region plan type per cell (`tools/w1plan.py` from the bible GIS; `docs/world/region_plan.tex`). |
| `assets/world/w1-layout.yaml` | Grid, terrain settings, regions (G J H D: letters, looks, scatter, herds, wander), `bands:` (game regions), sites, roads, `ferries:`, `keep:`, `overlays:`, `gaps:`. |
| `assets/world/towns/<id>.yaml` | Street-plan stamps from `tools/citygen.js` (`assets/world/cities.yaml` `stamp:`). |
| `data/places.yaml` | Town records (locations, services) that sites name with `town.record` or `town.plan`. |

## Grid
- Slots of 5° (lon −117.5 + 5c, lat 22.5 − 5r; 13 × 11), each a place of 64 × 64 squares (12.8 a degree). A slot with
  ≥ 8 continent cells is a place: 74, ids `bz_<row>_<col>`. One tileset, `w1`.
- Sites sit at the bible's coordinates; the land gives way (`fitLand`), never the site (CLAUDE.md).

## Passes (`tools/worldgen.js`, ≈15 s)
1. Terrain classes: region by smoothed biome shares under a domain warp; highland above `terrain.upland`; escarpment
   rim; relief tiers (hill, mountain, ledge, summit; `terrain.relief` km); rivers (Strahler ≥ 3) and lakes; swamp on low, flat, wet land;
   dry grass by aridity; canopy in 2 × 2 masses only.
1b. Tiers (`tiers:`, the east): steps of height on 2x2 blocks; cliffs on the risers (terrace edges topped with the
   level's ground, `tools/terrace.py`), walkable slopes where the land drops only north; ramps every `ramp.gap` blocks
   (some missing); small tops no ramp reaches turn to bare granite peaks. Worldgen sets terrace edges by block before the
   settle loop and turns short pieces to slopes. Slopes only join levels: no drops.
2. Canyons: passes and gorges carved into raised rock, sealed. A route's `levels` (one per path point) step the floor:
   terrace edges across it, the road climbing each as a slope; `ramps` join roadless routes (the High Road's riders'
   ledge).
3. Sites: stamps (towns from `makeTown` or a plan, mazes, marks), `fitLand` under each, `town.margin` of plain ground.
4. `keep:` places copied from the old output; `bands:` (snow, glacier, ice, coast dunes, salt, cenotes, sinkholes;
   Frost Line `terrain.frost`). Plan (`plan:`): each square's type (its region set by it in pass 1) resets open ground
   to the type's fill, or its patch in noise blobs ≥ `patch.clear` squares from another type; hills in the type's `hill` letter; swamp only in
   `wet` types; mesa/chalk only where `blocks` keeps them.
5. Falls, roads (cheapest path from each gate; fords, bridges), ferry landings.
6. Overlays; then until still: diagonals fixed, each place one piece, every place reached from the first start.
7. Ways across place edges (`edge: true` stairs), levels (multi-source from `homes:`, door `pockets`), wanderers and
   standing groups by band and level, herds, scatter, looks.
8. Output: `data/outdoors.yaml` (merged field by field over `data/places.yaml`; town records get `at`), the gap
   report `assets/world/w1-gaps.md`; `--preview out.ppm`, `--json out.json` for `tools/worldpage.js`.

## After a change
`node tools/worldgen.js assets/world/w1-layout.yaml`, `node tools/joins.js` (0 wrong corners), `node tools/bundle.js`,
`node tools/validate.js`; republish the preview (PLAN 1.11 link).

## Hand edits
Never in `data/outdoors.yaml`: `overlays:` for a patch, `keep:` to freeze a crafted place.

## Still to do
- Walked cities' street plans (kits: PixelLab budget); city walls (ART.md 17).
- Dungeons behind the phase-5 doors (PLAN phases 4-5).
- Shedantha (the NE island) and Uvue's corner are outside the extract.
