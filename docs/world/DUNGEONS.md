# Dungeons (phases 4-5)

Plans in `dungeons/<id>.md` from the template. Bible: `notes/bible/drafts/`. Prototype notes (archived):
`archive/docs/world/{temple,exeomo,orc-valley}-build-notes.md`.

Order: Isdi ring, then re-themes, then Zhomelonga and Iitanii rings (salt caves; Ihizingo, salted fields), then by tier.

| # | Dungeon | Bible | Tiers | Existing | Plan | Built |
|---|---|---|---|---|---|---|
| 1 | High Road pass | `dungeons_road_wastes.md`; `cities_southeast.md` Sharjavar | I-II | `orc_castle`, `orc_mines` | [draft](dungeons/high_road_pass.md) | [ ] |
| 2 | Karvar cellars | `dungeons_road_wastes.md` Smaller perils | I | `mill_cellars` | [draft](dungeons/karvar_cellars.md) | [ ] |
| 3 | Lost temple | `dungeons_road_wastes.md` | I-III | `temple_*` (7) | [draft](dungeons/lost_temple.md) | [ ] |
| 4 | Exeomo mine | `dungeons_highlands.md` | II-IV | `ember_*` (12) | [draft](dungeons/exeomo_mine.md) | [ ] |
| 5 | Chejeumu (D4) | — | I-II | `sarnak_fort` | [draft](dungeons/chejeumu.md) | [ ] |
| 6 | Drowned Ingouma | `dungeon_ingouma.md` | I-IV | — | [draft](dungeons/drowned_ingouma.md) | [ ] |
| 7 | Ihizingo | `dungeons_road_wastes.md` | I-II | — | [draft](dungeons/ihizingo.md) | [ ] |
| 8 | Inggomi | `dungeons_road_wastes.md` | II-III | — | [draft](dungeons/inggomi.md) | [ ] |
| 9 | Smaller perils | `dungeons_road_wastes.md` | I-III | — | draft: [salt caves](dungeons/salt_caves.md), [salted fields](dungeons/salted_fields.md), [Omomi](dungeons/omomi.md), [Ibrati](dungeons/ibrati_tomb.md), [catacombs](dungeons/nombangom_catacombs.md) | [ ] |
| 10 | Labyrinth | `dungeons_highlands.md` | II-IV | gorge (to move) | [draft](dungeons/labyrinth.md) | [ ] |
| 11 | Ritromgago | `dungeons_dead.md` | II-IV | — | [draft](dungeons/ritromgago.md) | [ ] |
| 12 | Ngoumigami | `dungeons_dead.md` | III | — | [draft](dungeons/ngoumigami.md) | [ ] |
| 13 | Shegambea | `dungeons_dead.md` | III-IV | — | [draft](dungeons/shegambea.md) | [ ] |
| 14 | Ice fortress | `dungeons_highlands.md` | III-IV | — | [draft](dungeons/ice_fortress.md) | [ ] |

## Template

```markdown
# <Dungeon>
Status: draft | ruled <date> | building | built <commit>. Bible: <file, section>.

## Areas
| Area | Tier | Footprint | Place id | Exists | Denizens | Set-piece |
## Entrances and links
## Three settings (per area: combat, sneaking, talking; allies and standing)
## Reused
## Monsters and NPCs
| Who | Id | Sprite (have / need: one line) | Target M |
## Art (never create_character)
## Quests and flags
## Sims: tiers.js --enc, crawl.js, pace.js (≈ a day an area)
## Checklist
- [ ] maps - [ ] data - [ ] art - [ ] tiers - [ ] crawl - [ ] pace - [ ] tests, validate - [ ] screenshots - [ ] user played
```
