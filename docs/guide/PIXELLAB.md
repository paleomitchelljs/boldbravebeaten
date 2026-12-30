# PixelLab

## Access
- MCP `pixellab` (`mcp__pixellab__*`; load via ToolSearch). Help and prices: `search_help(tool=...)` (free).
  Balance: `get_balance`.
- Free tools: `pixelart_workbench(argv=['describe','start'])`, `vfx_workbench`.
- Jobs async: start, `wait_for_jobs`. Pull: `node tools/pixellab-pull.js` or `assets/wip/<set>/fetch.sh`/`pull.sh`
  (ids in `ids.txt`).
- Cloud sessions: `node tools/pixellab.js TOOL '{json}'` (HTTP; the environment holds the key as a network secret for `api.pixellab.ai`,
  so send no header). In bulk: `tools/pxsets.js` with a manifest and a stop. Pictures come from `api.pixellab.ai/mcp/.../download`;
  the `backblaze` links in replies are not reachable there and not needed.
- Output ours to publish (terms 3.3); not for training other models.

## Rules
- Never `create_character`. Never generate or animate characters, except the ledger's list, in order
  (`docs/guide/ANIMATION-LEDGER.md`).
- Tiles, props, kits, objects, pixel edits: fine, within budget.
- Spend only within a user-set budget. Stop at its check-in.
- Log spend: world `assets/wip/w1/README.md`, towns `assets/wip/cities/README.md`, figures the ledger.
- Re-pull overwrites hand-patched frames in five folders (ledger lists them): copy first.
- Known-good: tiles 64 px high top-down, `create_tiles_pro` 25-tile sets; kits view 90, walls 2 squares at 48.19°;
  big props 256-px `create_1_direction_object`.

## Budget
Allowance 10,000 a cycle. Last reset 2026-12-24, next 2027-01-24. The open budget is the last line of this file; the others are spent or closed.

| Date | Budget | Spent | Balance |
|---|---|---|---|
| 2026-11-24 | tiles + animations, stop 7730 | 1378 | 8352 |
| 2026-11-24 | world art ≤ 1000 | 161 | 8191 |
| 2026-11-24 | towns ≈ 700 (Zhomelonga pilot) | 50 | 7905 |
| 2026-11-25 | world art pass 2 | 177 | 7728 (past check-in) |
| 2026-11-29 | world phase 2, all of `docs/world/ART.md` ≤ 745; stop 6918 | 136 + 125 (some not ours: character jobs on the account) | 7402 |
| 2026-11-29 | same; 2.4 settlements A, B (wall, 5 kits, props, 3 gates) | 15 (not ours) + 170 | 7217 |
| 2026-11-29 | same; 2.4 cities, sarnak; 2.5 doors; cenote retry | 265 | 6952 |
| 2026-11-30 | step 1: 5 kits (Iitanii, Emagrip, Free Cities), ferry jetty; walls not bought (tool denied) | 60 | 6892 |
| 2026-11-30 | step 1: 7 city walls (`create_topdown_tileset` pro, tall, chained on citywall's grass) | 175 | 6717 |
| 2026-11-30 | tile pass 2 (ART.md 18): 26 sets, 7 joins, 11 kits, 13 prop packs, 1 set-piece | 1075 | 5642 |
| 2026-11-30 | tile pass 2 batches 4-6: 40 sets (paving, overworld, dungeon, joins), 6 kits, 12 prop packs | 1180 | 4462 |
| 2026-11-30 | tile pass 2 batch 7: 20 sets (cliffs, ruin walls, interiors, farmland, forests, joins) | 500 | 3962 |
| 2026-11-30 | step 2, 4: animations (ledger "Cycle of 2026-11-30"; the White) | 221 | 3741 |
| 2026-11-30 | tile pass 2 batch 8: 28 sets (joins, liquid wall feet, lava deck, oasis, ground variants) + 2 re-rolls | 750 | **2991** (7009 used: check-in) |
| 2026-12-07 | art pass pilot: gcliff2, dunes2 (rejected), dunes3, Barjiy house and civic kits | 95 | 2886 |
| 2026-12-07 | overhaul phase 0: root (lake water → grass) A and B | 50 | 2836 |
| 2026-12-08 | overhaul phase 1: 27 sets, 17 kept | 675 | 2161 |
| 2026-12-09 | ART-IMPROVEMENT C8: 3 kits, 2 doors | 32 | 1350 |
| 2026-12-15 | EQ biome pass E1-E3 (cap 600, stop 479): jungle floor 2 tries, 10 map objects | 60 | 1019 |
| 2026-12-15 | EQ biome pass E7-E8: 6 map objects | 6 | 1013 |
| 2026-12-15 | Structure F4: 9 mountain sprites (5 kept) | 9 | 1004 |
| 2026-12-15 | F4 mountain tiers: foot, slope x2, snow (pro sets) | 100 | 904 |
| 2026-12-16 | Granite mountains (the user): bare rock over grass x2 (`granite-rock`, `granite-rock2`, kept); 110 more since 904 not this session's (the granite cliff, ledge, stairs WIP) | 50 | 744 |
| 2026-12-16 | Zones: 7 ground sets (6 kept), 41 map objects (39 kept) | 216 | 528 |
| 2026-12-26 | Art revision (the user: ≤ 2500, no characters; stop 7500): clean ground and cliff sets, fills, 6 decor packs, Isdi's wall and 40 building pictures | 880 | 9120 |
| 2026-12-26 | Same: Isdi's doors (24 tries into a wall, 9 doorways, 3 houses) | 36 | 9084 |
| 2026-12-26 | Same: markers beside doors (notice board, votive candles, training post; 2 tries each) | 6 | 9078 |
| 2026-12-26 | Same: Isdi's shrine and kings (2), eight towns' buildings, doors and walls (271) | 273 | 8805 |
| 2026-12-27 to 12-30 | The user's three new heroes: Kalazar Kavachi, Ishicktisha, Krishina | 75 | 8730 |
| 2026-12-30 | Vox Machina book sprites (the user: ≤ 100, new characters allowed for it; `assets/voxmachina/`): 8 characters | 75 | 8655 |
| 2026-12-30 | Vox Machina Book 1 scenes (the user: ≤ 100; kept outside this repo): 27 drafts, extras and Scanlan redone | 55 | 8600 |
| 2026-12-30 | Ogre made by the user (not logged: by the balance) | 10 | 8590 |
| 2026-12-30 | Ogre animated (the user; ledger) | 26 | 8564 |
| 2026-12-30 | Vox Machina book: Grog's cheerful faces (56 of its 100) | 1 | 8563 |
| 2026-12-30 | Beren's three companions animated (the user; ledger) | 62 | 8501 |
| 2026-12-30 | Stripe and the falcon made by the user (by the balance) | 20 | 8481 |
| 2026-12-30 | Stripe and the falcon animated (the user; ledger) | 21 | 8460 |

**Open budget (the user, 2026-11-30):** in order: (1) all needed world tiles; (2) animate needed sprites (ledger);
(3) list sprites for the user to generate, then animate them; (4) animate the White. Step 1 estimate ≈ 270: city walls
(ART.md 17, 8 × 25), kits for walked cities with none (Iitanii, Edhavab, Moelra ≈ 60), jetty 10. Check in at 6650.
Joins (ART.md 11) not needed: `joins.js` 0.

**Extended (the user, 2026-11-30):** generate tiles (then the open budget's next steps) until at least 7000 used this
cycle (balance ≤ 3000); check in then. Order: `docs/world/ART.md` 18 (tile pass 2). Done 2026-11-30 (7009 used).

**World finish (the user, 2026-11-30):** tiles only, cap 1200 (stop at balance 1791). No sprites or animation until the
world and dungeons are built (stand-ins fine). Spend only on sets the map work shows missing.

**Art pass (the user, 2026-12-07):** up to 1000 of the ~2981 left, on re-rolls for the art pass (`docs/world/ART.md` "Art pass"): pilot in the ten views first, then roll out once the per-set yield is known. Stop at balance 1981.

**Town figures (the user, 2026-12-11):** SPRITES.md group 1, new characters allowed for it; measure, then rank the rest. Spent 112 (balance 1238). Ledger "Cycle of 2026-12-11".
**Rows 1-2 (the user, 2026-12-11):** western townsfolk and recurring dungeon monsters. Spent 146 (balance 1092).
**Dried keeper remade (2026-12-11):** 13 (balance 1079).
**Zones (the user, 2026-12-16):** ≤ 500, `docs/world/ZONES.md`. Spent 216 (balance 528).
**EQ biome pass (the user, 2026-12-15):** ≤ 600 (stop at balance 479), git history. Spent 175 (balance 904).
**EQ dungeons (the user, 2026-12-17):** ≤ 500, `docs/world/EQ-DUNGEONS.md`. 10 pro sets, 91 objects, 14 doors: 347 spent (balance 528 → 181). Permafrost (2026-12-18, the remainder): 3 sets, 22 objects, 97 (balance 84). Door blends: 12 inpaints, 72; 2 repaints, 12 (balance 0; 12 over the ≈157 the user set). Refill 2026-12-24.
**Art revision (the user, 2026-12-26):** ≤ 2500, world art and tiling only (no character or NPC sprites); stop at 7500. Spent 1195 (balance 8805); 1305 left (`docs/world/ART-PLAN.md`). Checked against the account 2026-12-27: 1195 used, 8805 left; next refill 2027-01-24.
**Vox Machina books (the user, 2026-12-30):** ≤ 100, 8 base characters, standing only; `create_character` allowed for them. Spent 75 (balance 8655). Variants wait on the user's look and a new budget. Scenes: ≤ 100 more, spent 55 (balance 8600).
