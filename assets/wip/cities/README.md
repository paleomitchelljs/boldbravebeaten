# Towns: building kits (2026-11-24)

The walked towns (tools/citygen.js, assets/world/cities.yaml) are built from PixelLab building kits. A kit is a
matched set of pieces (floor, walls by outline, doorways, roofs by edge); tools/buildings.py lays them round a
footprint and draws each building type the town asks for as one picture.

The user (2026-11-24): buildings must be orthogonal to the grid, and scaled so the heroes are not taller than them.
The settings that give that:

- `create_building_kit`, `tile_type: square_topdown`, `tile_size: 64` (the open world's cell), `layout: materials`
  (10 generations at any size).
- `tile_view_angle: 90`: the floor is a true 64x64 square, as the game's ground is. The default (about 48 degrees) drew
  it 64x48, foreshortened.
- `wall_tiles: 3`, `wall_angle: 48.19`: a storey is 64 x cos(angle) px, so three of them stand 128 px, exactly two
  squares. The doorway opening is 96 px, a little over a hero (93 px: lizardfolk 1.45 squares). At 45 degrees with
  two tiles the wall was 90 px and the doorway 62, shorter than a hero.

Each piece sits on a 102x246 canvas; a square's floor is (19, 163)-(83, 227). The piece indices (the kit's own
placement rules) are in tools/buildings.py. Every kit unpacks as `p<index>.png` in `<kit>/z/`.

| Kit | Folder | Tile id | Walls / floor / roof (floor2) | Roof |
|---|---|---|---|---|
| Lizardfolk houses | saurian/house | 61d8f72b-1e44-43de-b4f6-7dc967fbb37e | grey-green carved stone blocks, a band of jade-green glazed tiles / worn grey flagstone / thick golden-brown reed thatch | round |
| Lizardfolk civic | saurian/civic | c1729146-0b42-4649-bb42-22a395441de2 | massive pale grey-green dressed stone, carved serpent frieze, copper-green inlay / polished green-veined stone / dark green glazed ceramic roof tiles | gable |
| Elven townhouses | saurian/elven | 721cf5ae-e507-4f98-9320-88164836791b | white lime plaster over dark carved timber frames, leaf patterns / pale wooden planks / mossy green wooden shingles | gable |
| Barjiy houses | barjiy/house | 0bcd8e36-bba6-458a-9810-eac9e9e70a73 | cold grey granite, black-lacquered timber beams and balcony rails / worn grey granite flagstones / dark blue-grey slate | gable |
| Barjiy temple, civic | barjiy/civic | 84333851-0644-4f18-8a45-cfb8d49c99cb | massive pale grey dressed granite, wave frieze, black-lacquered timber / polished pale granite / cobalt blue porcelain tile | round |
| Barjiy timber (Sharjavar, frontier) | barjiy/timber | 32140db0-b46d-4b86-a1b6-19b76967c740 | hauled timber planks on a fieldstone footing, painted shutters / rough planks / grey shingles | gable |
| Froglok reed halls | froglok/reed | a539a8e1-6e23-4639-b27f-f243d0e85406 | bundled golden reed ribs on dark stilts / plank decking / reed thatch | round |
| Froglok basalt (Ixiumu) | froglok/basalt | d6b09ea8-7403-43a9-95dd-f233e23c3ccf | black basalt, carved signs, copper trim / basalt flagstones / verdigris copper | round |
| Sarnak (Muulautlu) | sarnak/house | 1c61d1a8-a858-4bd4-89c5-265445d3a18e | ochre sandstone and white lime plaster, glyph inscriptions / ochre sandstone paving / white lime plaster | round |
| Iitanii houses | iitanii/house | 76254489-03cc-485c-9dd9-291f63b227e0 | dark red brick below, pale limestone above, parapet trim, dark shutters / worn dark red brick paving / pale limestone slab terrace | gable |
| Iitanii civic | iitanii/civic | 196b7ce6-6be7-41bb-b4a5-30b8f925cda9 | massive pale limestone over a dark red brick footing, carved cornice / polished limestone, red brick borders / dark red clay tiles | gable |
| Emagrip houses (Moelra) | emagrip/house | 3ffc5bc0-3932-41a4-b4a6-6583cb037a4a | whitewashed plaster over stone, narrow colonnade arches / swept pale dust-coloured paving / white plaster terrace | gable |
| Emagrip civic (Moelra) | emagrip/civic | 1732d6bd-80b3-4524-8334-3589951c7cee | massive white dressed stone, colonnade piers, bronze-green trim / polished white marble / pale grey slate | gable |
| Free Cities basalt (Edhavab) | freecities/basalt | 9737d785-f61b-4584-9af5-f01071fc09f8 | sloped black basalt carved with crested lizard faces, flaking pale plaster / dark basalt flagstones / grey felt and turf | round |

All `seed: 7`. Barjiy, froglok, sarnak kits: 2026-11-29 (world 2.4; bible `cities_southeast.md`, `cities_west.md` looks).
Iitanii, Emagrip, Free Cities kits: 2026-11-30 (bible `cities_west.md`, `cities_southeast.md` looks); seen as p20 only (Iitanii house reads all red; Emagrip house reads grey arches, not white). In `assets/world/cities.yaml` kits. Not drawn into any town yet (3.4). Wall descriptions end "16-bit RPG pixel art". Download again:
`https://api.pixellab.ai/mcp/tiles-pro/<id>/download`.

Trials, kept for reference: `saurian/kit` (f7db9f7c-…, default view: the squashed floor) and `saurian/kit90`
(a5225fda-…, floor square, two wall tiles at 45 degrees: walls too low).

## Spend

City art budget (the user, 2026-11-24): about 700 generations. Balance before: 7955.

| What | Generations | Balance after |
|---|---|---|
| Trial kits (default view; view 90 at 45 degrees) | 20 | |
| Zhomelonga's three kits | 30 | 7905 |
| World 2.4: Barjiy three, froglok two | 50 | (in the w1 log, 7217) |
| World 2.4: sarnak | 10 | (w1 log, 6952) |
| World art step 1: Iitanii, Emagrip, Free Cities (5 kits) | 50 | 6892 (with the jetty, below) |

ART-IMPROVEMENT.md C1, C6 (2026-12-09): `barjiy/house3` (b4e342d2-…), `barjiy/civic3` (505b7b36-…) replace house2/civic2
in Isdi (no slit pieces). `emagrip/{house,civic}-g`: free grade of the Emagrip kits (lighter values pulled down, warmed).
C8 (2026-12-09): `emagrip/house3` (ec6cac17-…, rejected), `emagrip/civic3` (0e82709c-…, roof pieces only: Emagrip's `roof:`), `iitanii/civic2` (629319ae-…, replaces civic). `doors/`: closed door art (map objects 10a22349-…, 09aa67fc-…), fitted to doorways by `tools/buildings.py`.
