# Files

Every doc, by category. Add new docs here.

## 1. General
| File | What |
|---|---|
| `CLAUDE.md` | Instructions. |
| `HANDOFF.md` | Next step, tracks, commit line. |
| `docs/GOALS.md` | What each track is for; standing rulings. |
| `docs/ISSUES.md` | Every open item, all tracks. |
| `README.md` | Public readme. |
| `docs/guide/FILES.md` | This index. |
| `docs/guide/TOOLS.md` | Commands. |
| `docs/guide/PIXELLAB.md` | Access, rules, budget. |
| `docs/guide/ANIMATION-LEDGER.md` | Allowed figure work, in order; figure spend. |
| `docs/guide/SPRITES.md` | Hero-art rule; character sprites to generate, with stand-ins. |
| `docs/guide/DATA.md` | `data/*.yaml` schema. |
| `art/README.md`, `art/characters/pixellab/README.md`, `art/items/README.md` | Game art: sources, licences. |
| `assets/README.md`, `assets/ideas/README.md` | Art scratch pad; `assets/ideas/refs/` images. |
| `assets/voxmachina/README.md` | Vox Machina book sprites and scenes (not game art): rulings, prompts, ids, spend, how scenes are built, variants to make. |
| `assets/wip/<set>/README.md` (30) | Per-set prompts, ids, build, spend. |
| `.claude/settings.local.json` | Local settings (ignored). |

## 2. World
| File | What |
|---|---|
| `docs/world/BUILD.md` | Steps: done, open. |
| `docs/world/CHECKS.md` | 3.8: W1 checks (tools, pace, reach, tiers, shots). |
| `docs/world/OVERWORLD.md` | Phase 1: rulings, sites, tiers, roads, terrain, levels, entrances, followers, keep slots. |
| `docs/world/AUDIT.md` | 1.10: existing world content v the bible. |
| `docs/world/ART.md` | Phase 2 (done): art list, wall stones by city, lessons. Live plan: `ART-PLAN.md`. |
| `docs/world/ZONES.md` | EQ zone redesign (2026-12-16): zone to slots, grounds, props, density. |
| `docs/world/region_plan.tex` | Region plan (2026-12-19, LaTeX): W1 terrain map by region from the bible GIS, 14 EQ-modelled terrain types, tiles, transitions, slot table. |
| `docs/world/EQ-DUNGEONS.md` | EQ dungeon redraws (2026-12-17): zone to dungeon, tools, quests, linking narratives. |
| `docs/world/VOICES.md` | How each people and major figure talks (2026-12-26): transcript counts, guarded answers, humor, lore rule, check. |
| `docs/world/NOTES.md` | Notes audit (2026-12-20): read, look, event kinds and actions; who wrote each; unearned facts moved to sources; per-note fixes. |
| `docs/world/ART-PLAN.md` | The live art plan: the user's rulings, standards, state, what makes what, open items, decisions, log. |
| `assets/wip/rev/` | The 2026-12-26 art: PixelLab manifest (`sets.json`, `ids.json`), raw sheets, edges, decor. |
| `assets/wip/pass2/README.md` | Tile pass 2 (ART.md 18): ids, log, what is wired. |
| `docs/world/DUNGEONS.md` | Phases 4-5: order, status, template. |
| `docs/world/dungeons/*.md` | Per-dungeon plans (phase 4). |
| `docs/world/CALENDAR.md` | 5.0: calendar model, data keys, conds, events by plan. |
| `docs/world/METHOD.md` | How worldgen works. |
| `assets/world/w1-gaps.md` | Generated gap report. |
| `assets/world/w1-layout.yaml`, `cities.yaml` | Generator inputs. |
| `tools/worldpage.html` | Template of the world preview page (`tools/worldpage.js`). |
| `notes/bible/` (local, ignored) | Game bible. `brief/BRIEF.md` skeleton; `drafts/*.md` sections; `work/decisions.md` rulings; `work/conflicts.md`, `work/changes_*.md` audit; `QUEUE.md`; `reconcile.md`; `brief/data_cities.md` coordinates. Claude Doc project `58ab1aa2-5cbc-445c-b469-6d0d07f699b2`. |
| `docs/reference_world/` (local) | Raster, story-bible LaTeX, sims. 446 MB. |

## 3. Melee
| File | What |
|---|---|
| `docs/melee/BUILD.md` | Steps: done, open. |
| `docs/melee/ACTION-BAR.md` | Draft: a hero's own action bar of symbol slots (blows, actions, spells, feats); rulings A1-A8. |
| `sim/FINDINGS.md` | Sim numbers, newest first (all tracks). |

## 4. Magic and items
| File | What |
|---|---|
| `docs/magic/BUILD.md` | Steps: done, open. |
| `docs/magic/OVERHAUL.md` | Prepared spells and components (the user, 2026-12-09): design, steps M1-M9. |
| `docs/magic/gear-trial.md` | Weapon layer test. |

## Archive
Superseded docs, plans and prompts are deleted; read one with `git show 7c86f780:archive/docs/<path>` (the last commit that has them).
`ART-IMPROVEMENT.md`, `ART-REVISION.md` (code comments cite their items): `git show 5ce87dcf:docs/world/<file>`.
`archive/sim-results/`, `archive/art/jungle-v1/README.md`.

## Claude memory (outside repo)
User background, writing tone, response style. Project facts stay in the repo.
