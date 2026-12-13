# Magic and items: open items

Plan: `PLAN.md`. Full text: `archive/docs/HANDOFF-to-2026-11-29.md`.

## Rulings
- [ ] Healing: Heal and Lifegift should prevent death and restore CON (the user, 2026-11-11). Now: 1 CON, rest stamina
  (`CONFIG.magic.heal`).
- [ ] Bolts undodgeable: confirm.
- [ ] Unbound summons: a third side?
- [ ] Wall of fire back to someone?
- [ ] Lantern raises only friends: fine?
- [ ] F11 the cost of Arcane: now worth ~0 a rank in a fight (FINDINGS "Magic F11"); a pure unlock of seven trees.
  Give it a fight number, split the unlocks, or leave?
- [ ] Spawnee (sword + buckler) casts nothing before Battle Casting (L8): plan order, or a hand freed to cast?
- [ ] Healer in a crawl (FINDINGS "Magic 3.3"): healing lifts clears (hall L1 4 → 19 of 30) but an archer in the slot
  clears more at L1 (30); equal at L5. After-fight call-back ~never fires. Fine, or give Heal more?
- [ ] karvar_shrines ghosts: a 40-beat stalemate in every crawl (weapons don't hurt them; Drain Life not cast at them).
  By design or an AI gap?
- [ ] Mage wins every pair fight L1-L8 on 8-9 of 13 preps (FINDINGS "Magic 2.2-2.3"): limited by the day. Fine?

## Magic
- [ ] Only single-target Restore raises the dead; town priests raise anytime.
- [ ] Not built: Ethereal, Counterspell, Reflect (reactions); Focus Bond (audit: delete); Mysticism's unlocking and
  foresight spells (OVERHAUL.md).
- [ ] Not simmed: named spell numbers (OVERHAUL.md M9); Overchannel; prep times and
  monster preps (by tier, `CONFIG.magic.prep.monster`); pouch yield per fight.
- [ ] M3 defaults to confirm: preps live on their maker (`c.preps`), not the shared pack; a new hero starts with 2 of
  each spell known; Channel now pours stamina into an ally (no pools to fill); Overchannel casts an unprepped known
  spell for 2 harm a tier; feats' old `cost` and gear `prepCut` and Familiar cut prep time; backlash against tier x 2.
- [ ] Spell ranges lengthened (sim/FINDINGS.md "Spell range", 2026-12-12). To rule: level 8 archers still win 100% (a broadhead to the head v a burn wound 1): bolt magnitude by level or Arcane, or aimed spell bolts.
- [ ] Reagent traits (OVERHAUL.md "Reagents", 2026-12-12) to confirm: the table, once a prep (one a good relaxed for rare ones: the user 2026-12-12), charges and monsters without. Not built: books, an Alchemy read, kind lists following traits.
- [ ] Ritual components (`CONFIG.ritual.components`: ink, candle, chalk...) are still apart from the spell components
  goods; fold in at M7.
- [ ] M4 defaults to confirm: Quick Prep and Thrift 2 ranks each from novice, needing the school feat; signatures gated at learning only (prep and cast of a known one need nothing more); monsters exempt; Hexer dropped, Blessing and Cleansing now double durations, Firestorm +2 magnitude; Enchantment's tree has only the school three.
- [ ] M5 defaults to confirm: monster preps I 3, II 2, III 1, IV 1; pouch 25% a component unit of each spell known; book drops (bosses always, shamans 20-50%); books copied and kept (old primers no longer used up), an hour and ink and paper a spell.
- [ ] M6 defaults to confirm: forms cost x2; potions and talismans on the user only; scrolls no backlash; charges never come back; a fresh charge replaces an old one; a charged weapon uses the wielder's INT and Arcane for its bane's contest; Brew Potions novice, the rest apprentice, Charge Item Arcane 3.
- [ ] M7 defaults to confirm: laid magic lasts a day; ward zone radius 2, circles 1; binding roots 3 beats with no contest; summoning circle binds and doubles; circles cost components, runes and wards a prep. Not built: a foe laying runes; runes seen by Perception.
- [ ] M8 defaults to confirm: Bind Item at expert; 10x components and time plus a gem; bound weapons' bolts are a power, not on-hit; a bound boon or ward lasts the whole fight.
- [ ] M9 supply (FINDINGS "Magic M9"): no moderates from foes in tier I-II places (but the sewer); gems scarce. Moderates in early purses, or tier II a market spell?
- [ ] AI: a caster out of bolts baits in a loop (mystic); casters don't kite (bolts not `ranged` in the kite test).
- [ ] Shop potions (goods `kind: potion`) still not usable in a fight.
- [ ] Lost with the words (M2): free modifiers (Far, Long, Strong, Wide on any spell), area wither (Take Life Wide),
  Summon + Bind bound summons (now Living Flame only). Back as spells or school feats if wanted (M4).
- [ ] Review §19 soft cover, friendly fire adjacent (kept, modified); §22 healing marks (withdrawn).

## Items
- [ ] Crafting does nothing (`crafts.yaml`).
- [ ] Not simmed: strong magic items; wear and weariness.
- [ ] Epics: twelve in the bible, none built.
- [ ] Gear trial: waiting on the user's step 1a (8 standing views + south punch, shortsword layer, bare froglok).
