# Dungeons (phases 4-5)

Plans in `dungeons/<id>.md` from the template. Bible: `notes/bible/drafts/`. Prototype notes (archived):
`archive/docs/world/{temple,exeomo,orc-valley}-build-notes.md`.

Order: Isdi ring, then re-themes, then Zhomelonga and Iitanii rings (salt caves; Ihizingo, salted fields), then by tier.

| # | Dungeon | Bible | Tiers | Existing | Plan | Built |
|---|---|---|---|---|---|---|
| 1 | High Road pass | `dungeons_road_wastes.md`; `cities_southeast.md` Sharjavar | I-II | `orc_castle`, `orc_mines` | [ruled 2026-12-05](dungeons/high_road_pass.md) | built e3baef1e; user to play |
| 2 | Karvar cellars | `dungeons_road_wastes.md` Smaller perils | I | `mill_cellars` | [ruled 2026-12-05](dungeons/karvar_cellars.md) | built; user to play |
| 3 | Lost temple | `dungeons_road_wastes.md` | I-III | `temple_*` (7) | [ruled 2026-12-05](dungeons/lost_temple.md) | built (interiors kept); user to play |
| 4 | Exeomo mine | `dungeons_highlands.md` | II-IV | `ember_*` (12) | [ruled 2026-12-05](dungeons/exeomo_mine.md) | built (interiors kept); user to play |
| 5 | Chejeumu (D4) | — | I-II | `sarnak_fort` | [ruled 2026-12-05](dungeons/chejeumu.md) | built (C2 map kept); user to play |
| 6 | Drowned Ingouma | `dungeon_ingouma.md` | I-IV | — | [ruled 2026-12-05](dungeons/drowned_ingouma.md) | built (overlay + 2 doors); built (overlay + 2 doors; Last Door to the Tithe Road); user to play |
| 7 | Ihizingo | `dungeons_road_wastes.md` | I-II | — | [ruled 2026-12-05](dungeons/ihizingo.md) | built (overlay + 2 doors); user to play |
| 8 | Inggomi | `dungeons_road_wastes.md` | II-III | — | [ruled 2026-12-05](dungeons/inggomi.md) | built (overlay + 2 doors); user to play |
| 9 | Smaller perils | `dungeons_road_wastes.md` | I-III | — | ruled 2026-12-05: [salt caves](dungeons/salt_caves.md), [salted fields](dungeons/salted_fields.md), [Omomi](dungeons/omomi.md), [Ibrati](dungeons/ibrati_tomb.md), [catacombs](dungeons/nombangom_catacombs.md) | built (marks + 1 door each); user to play |
| 10 | Labyrinth | `dungeons_highlands.md` | II-IV | gorge (to move) | [ruled 2026-12-05](dungeons/labyrinth.md) | built (overlay + 4 doors); user to play |
| 11 | Ritromgago | `dungeons_dead.md` | II-IV | — | [ruled 2026-12-05](dungeons/ritromgago.md) | built (overlay + 3 doors); user to play |
| 12 | Ngoumigami | `dungeons_dead.md` | III | — | [ruled 2026-12-05](dungeons/ngoumigami.md) | built (overlay + 2 doors); user to play |
| 13 | Shegambea | `dungeons_dead.md` | III-IV | — | [ruled 2026-12-05](dungeons/shegambea.md) | built (overlay + 2 doors); user to play |
| 14 | Ice fortress | `dungeons_highlands.md` | III-IV | — | [ruled 2026-12-05](dungeons/ice_fortress.md) | built (overlay + 3 doors); user to play |

## Cross-plan rulings (the user, 2026-11-30)
Per-plan rulings: defaults, no asking (the user, 2026-12-05). World built and populated first; encounters and quests later.

| Item | Ruling |
|---|---|
| Water | `wading` (slow) or blocking only; swimming only if a plan needs it. |
| Calendar | Plan one (PLAN 5.0). Named nights (Moon Night, Ihizingo's eleven, salvage sale) run on it, not on loose flags. |
| Flags | Loose flags fine. Tidied 2026-12-12: `tools/flags.js` audits; every read flag has a setter. |
| Factions | Add as many as the plans need. |
| Balance | Broad strokes only. Retiers (minotaur, sarnak, venril, …) wait; spectre retune approved. |
| Werewolves | Cursed people, not fauna: fine on W1. |
| Art | PixelLab order: world tiles, animate needed sprites, sprite list to the user (they generate; then animate), the White last. |

## Loose flags
Add each new flag at build. Set by / read by. Audit: `node tools/flags.js` (2026-12-12: 246 flags, 0 read-never-set; 124 set-never-read, hooks for quests).
| Flag | Set by | Read by |
|---|---|---|
| `ritromgago_done` | Ritromgago: Jabiku alive and stopped (dialogue) | Jabiku `join` |
| `slayers_oath`, `ring_cell_caught`, `ibrati_lodge_standing` | `lodge_warden` `swear` (after `slayers_oath_read`), ringcell beaten, `lodge_warden` `deed` | `deed`; Crusader `join` |
| `kalavar_freed`, `kalavar_duel_won` | High Road D: cage lock, mud-pit champion | Kalavar `join` |
| `cairn_paid`, `musk`, `gnoll_laughter`, `den_audience`, `audience_asked` | High Road A, B: cairn scouts, musk note, Old Tally, Mouzriira, Mboa | gnoll `peaceFlags`, Mouzriira |
| `told_tally`, `tally_evidence`, `heir_trade_found`, `told_mouzriira_heir`, `iirajou_bargain`, `iirajou_dead`, `packmother_dead`, `den_massacre`, `griffon_found`, `mboa_quiet` | High Road A, B | topics, `packmother_asks` |
| `toll_paid`, `receipt_forged`, `toll_breakers_wave`, `toll_schedules`, `kasra_has_evidence`, `marshal_has_evidence` | High Road C, S | toll and Narrows `peaceFlags`, topics |
| `debt_gate_paid`, `quarry_revolt`, `burn_ground_seen`, `pit_challenge`, `pit_won`, `islag_dead`, `contract_found`, `contract_read`, `hilth_trust`, `factor_letters` | High Road D, D2, E | valley `peaceFlags`, pens alt, Islag, `the_debt` |
| `lists_read`, `names_given`, `shrine_guards_down` | Karvar cellars 2: family-lists, mother-ghost, skeleton | ghosts `peaceFlags`, mother-ghost |
| `thaarnou_water`, `nyumbe_leads`, `ntaba_name_read`, `midwife_broken`, `eater_stilled`, `ntaba_eater_dead` | Lost temple: Thaarnou, Nyumbe, the dais, the Midwife, (nothing yet), the Eater | raiders/diggers, stair Statue, Eater `peaceFlags` |
| `short_freedom_seen`, `mboa_leave`, `factor_hire`, `brigsaavr_guest`, `pavur_promise`, `overseers_ledger_read`, `lodge_scout_met` | Exeomo: cairns, Mboa, Factor, Brigsaavr, Pavur, gallery ledger, carter | Jouwa, later quests |
| `raiders_parley`, `portage_asked`, `chejeumu_cache_taken`, `chejeumu_niche_read` | Chejeumu: sergeant or warden, portage crew, cellars | portage quest, Ingouma names |
| `quiwo_truce`, `reed_wall_asked`, `iwomba_letter`, `house_of_sun_seen`, `ice_split_seen` | Ingouma 1-2: Quiwo, Umiwia, Iwomba, roofs | Down Stair, Ixiumu talkers |
| `idu_count`, `thaada_toll_paid`, `pickers_met`, `crown_bounty_seen`, `children_escaped_seen`, `dexenga_told`, `dexenga_laid`, `crown_regalia_seen`, `snake_glass_found` | Ihizingo | nights clock, Inggomi stone |
| `sirrip_pass`, `umeja_met`, `dead_patrol_known`, `ibexu_map_seen`, `stone_wall_seen`, `cistern_sewer_seen`, `ossuary_ledger_read`, `ime_dead` | Inggomi | the return, Ihizingo stone |
| `salt_warden_paid`, `convict_chart`, `salt_ledger_read`, `miisib_records_read`, `sluice_plans_asked`, `sluice_plans_found`, `lampmen_stash_found`, `omomi_beast_dead`, `ring_cell_helped`, `lodge_told_ribs`, `slayers_oath_read`, `nb_bull_dead`, `nb_far_door`, `nb_leave` | Smaller perils | Ritromgago link, Burbuma, Lodge oath |
| `thread_named`, `howl_stones_learned`, `twelfth_foundation_seen`, `lessa_named`, `mourner_grandson`, `first_things_seen`, `compact_read` | Labyrinth 1-2 | the Centre, Karvar (Lessa) |
| `raking_song_heard`, `rm_chips_known`, `rm_chips_source`, `rm_keeper_owes`, `rm_guard_told`, `rm_wage_promised`, `rm_strike_won`, `rm_ama_released`, `rm_lockstone_known`, `rm_lockstone_bought`, `enyo_ledger_known`, `enyo_doubts`, `yozha_shelter`, `lumbe_ring_known`, `nzhola_found`, `rm_order_known`, `ngoro_paid`, `ngoro_turned`, `rm_ledger_taken`, `rm_dig_flooded`, `rm_door_open`, `rm_nine_woken`, `rm_nine_named`, `rm_oath_read`, `rm_dream_seen` | Ritromgago | door, Ama, the Nine, Guard, later quests |
| `ng_watch_pass`, `ng_rite_known`, `ng_colony_laid`, `ng_hourglass_led`, `ng_burynai_ways`, `ng_chit_seen`, `ng_fever_known`, `ng_cistern_found`, `ng_fever_dust`, `ng_ghost_freed_1`, `knows_letters_8896`, `knows_slaying_order`, `knows_ledger`, `ng_register_found`, `ewulonga_turned`, `ng_lectern_seen`, `ng_exam_ended`, `ng_exam_east`, `ng_exam_name`, `ng_examination_passed`, `ng_name_given` | Ngoumigami | Shegambea, Ritromgago, later quests |
| `sg_moon_night`, `sg_patient_token`, `sg_thiwe_known`, `sg_gardens_known`, `sg_names_seen`, `sg_mulongas_known`, `sg_pardon_asked`, `sg_customs_known`, `sg_guest`, `sg_compact`, `sg_hoard_known`, `sg_marshal_right`, `sg_heir_named`, `sg_serves_venril`, `sg_register_named`, `sg_archive_read`, `sg_gardens_seen`, `sg_culture_taken` | Shegambea | later quests |
| `ice_reeve_met`, `ice_gauge_books`, `ice_barjiy_pact`, `ice_lodge_found`, `rime_champion`, `ice_tunnel_known`, `ice_guest_rite`, `ice_song_read`, `ice_white_parley`, `ice_white_word`, `white_confession`, `ice_cap_held`, `kept_thawed`, `shefewule_letter`, `ice_vault_seen`, `ice_letters_read`, `winter_scale_taken` | Ice fortress | Drowned Ingouma (the Judgement), Exeomo (the Red), later quests |
| `ig_wall_names`, `ig_choir_song`, `ig_wall_copied`, `ig_edembe_bested`, `ig_iyenja_found`, `ig_wenmar_orders`, `ig_crown_taken`, `ig_white_shape`, `ig_knots_read`, `ig_judgement`, `ig_king_rests`, `ig_tablet_read`, `ig_scouts_found` | Drowned Ingouma 3-4 | later quests |
| `iitanii_knots_rubbed` | `imri_javar` `rubbing` (Iitanii, Frontier Post; stand-in for the citadel heist) | Quxamba `knots` |
| `herd_asking_won`, `willing_tithe`, `mother_boon_asked`, `making_seen`, `tithe_pens_seen`, `tithe_marks_read`, `tithe_orders_seen`, `bone_shrine_seen`, `tithe_ghost_met` | Labyrinth 3-4 | later quests |
| `first_slain_name` | Ngoumigami: Xalgoz `name` | Ritromgago's Nine-Lock Door |
| `venril_answer_known`, `zhulu_takes_jabiku` | `venril_npc` `dragon`; `zhulu_mazhaze` `jabiku` (Numbagagu, Dragon Temple) | Jabiku `ritromgago_done`; the Nine-Lock Door |
| `salt_long_open` | salt caves fall (force) or Jabiku's `gallery` topic | both maps |
| `sarnak_warden_dead` | Chejeumu C2 | Chejeumu |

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
