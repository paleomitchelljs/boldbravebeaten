/*
 * The character sheet pop-up: a portrait, the gear in dropdowns, the numbers in small tiles, and an (i) for anything
 * that needs explaining. Opened by clicking a party member or a token on the map. Foes get the same sheet, read-only.
 */
(function (G) {
  'use strict';
  const UI = G.UI;
  const { h, bar, toast, ibtn, icon, tip } = UI;
  const C = G.Character;
  const World = G.World;
  const Items = G.Items;
  const Equip = G.Equip;
  const D = G.DATA;

  UI.Overlays = UI.Overlays || {};

  // Held slots, then the worn slots in data/rules.yaml (game.wornSlots).
  const slotOrder = () => ['main', 'side', 'off', 'shield', 'body'].concat(Equip.wornSlots().map((w) => w.id));
  const slotName = (slot) => (Equip.slotList().find((x) => x[0] === slot) || [slot, slot])[1];
  const ATTR_NAME = { STR: 'Strength', CON: 'Constitution', DEX: 'Dexterity', SPD: 'Speed', INT: 'Intellect', WIL: 'Will', WIS: 'Wisdom', CHA: 'Charisma' };
  const ATTR_INFO = {
    STR: 'Force: damage, grappling, carrying heavy gear.', CON: 'Toughness: staying up through a bad wound (shock), bleeding, poison and disease; with WIL, stamina regeneration.', DEX: 'Aim, parrying, locks and traps.',
    SPD: 'How fast you act (every action\'s ticks), movement, stealth.', INT: 'Magic, lore, deception.', WIL: 'Resolve: acting through wounds (pain), coming round, fear, stamina regeneration and resisting magic.',
    WIS: 'Perception and reading people.', CHA: 'Charm, appeal and bargaining.',
  };

  const itemName = (it) => (it ? (it.kind === 'weapon' || it.kind === 'armor' || it.kind === 'shield' ? Items.itemName(it) : it.name) : '');

  // The dropdown for one slot: what is worn, what the pack could put there, and "empty".
  function slotRow(game, o, c, slot, editable) {
    const w = game.world;
    const cur = Equip.itemIn(c, slot);
    const label = slotName(slot);
    const opts = [h('option', { value: 'keep', selected: true }, cur ? itemName(cur) : '— empty —')];
    if (editable) {
      if (cur) opts.push(h('option', { value: 'none' }, '↧ Take off'));
      if (Equip.isWorn(slot)) {
        for (const [id, n] of Object.entries(w.pack.goods)) {
          const g = World.goodDef(id);
          if (g && g.kind === 'trinket' && Equip.wornFor(g.slot).includes(slot)) opts.push(h('option', { value: 't:' + id }, `${g.name}${n > 1 ? ' ×' + n : ''}`));
        }
      }
      // Gear from the pack: weapons, shields, and armor pieces for any location they cover.
      {
        w.pack.gear.forEach((it, i) => {
          if (!Equip.fits(it).includes(slot)) return;
          const chk = Equip.canEquip(c, it, slot);
          opts.push(h('option', { value: 'g:' + i, disabled: !chk.ok }, itemName(it) + (chk.ok ? '' : ` (${chk.reason})`)));
        });
      }
    }
    const change = (e) => {
      const v = e.target.value;
      if (v === 'keep') return;
      let r = { ok: true };
      if (v === 'none') r = Equip.unequip(w, c, slot);
      else if (v.startsWith('t:')) r = Equip.equipTrinket(w, c, v.slice(2), slot);
      else r = Equip.equip(w, c, w.pack.gear[Number(v.slice(2))], slot);
      if (r && r.ok === false) toast(r.reason);
      for (const l of (r && r.lines) || []) toast(l);
      game.openOverlay('sheet', o); game.render();
    };
    if (!cur && opts.length < 2) return null;
    const detail = cur && cur.kind ? Equip.describe(cur) : cur ? cur.blurb : '';
    return h('div', { class: 'gear-row' + (cur ? ' filled' : '') },
      h('span', { class: 'label' }, label),
      UI.itemIcon(cur, 24, Equip.locOfSlot(slot)) || h('span', { class: 'itemicon none' }),
      editable && opts.length > 1 ? h('select', { 'aria-label': label, onchange: change }, opts) : h('span', { class: 'gear-name' }, cur ? itemName(cur) : '—'),
      detail ? tip(detail, itemName(cur)) : h('span', { class: 'tip-gap' }));
  }

  function gearTab(game, o, c, editable) {
    const shown = slotOrder().filter((s) => s !== 'off' || (c.weapons.some((x) => D.WEAPONS[x.type] && D.WEAPONS[x.type].offhand) || Equip.itemIn(c, 'off') || (editable && game.world.pack.gear.some((it) => Equip.fits(it).includes('off')))));
    const nat = (c.natural || []).map((t) => D.WEAPONS[t] && D.WEAPONS[t].name).filter(Boolean);
    const ai = C.armorInfo(c);
    const sh = c.shield ? Items.shieldStats(c.shield) : null;
    const slots = shown.filter((s) => editable || Equip.itemIn(c, s));
    const rows = slots.map((s) => slotRow(game, o, c, s, editable));
    const empty = editable ? slots.filter((s, i) => !rows[i]) : [];
    return h('div', { class: 'stack tight' },
      c.side === 'party' ? null : h('div', { class: 'gear-row filled' }, h('span', { class: 'label' }, 'Wields'), h('span', { class: 'gear-name' }, nat.length ? nat.join(', ') : (C.wieldedWeapon(c) ? Items.itemName(C.wieldedWeapon(c)) : 'Unarmed')), h('span', { class: 'tip-gap' })),
      h('div', { class: 'gear-grid' }, rows.filter(Boolean)),
      empty.length ? h('p', { class: 'small muted' }, `Nothing for: ${[...new Set(empty.map(slotName))].join(', ').toLowerCase()}`) : null,
      h('div', { class: 'chips' },
        c.armor ? h('span', { class: 'chip', title: 'Torso armor: mitigation by damage type once wear is counted. Other locations have their own piece, or none.' }, `Torso P${ai.effMit.P} S${ai.effMit.S} B${ai.effMit.B}`) : h('span', { class: 'chip' }, C.armorPieces(c).length ? 'Torso bare' : 'No armor'),
        c.armor ? h('span', { class: 'chip', title: 'Armor durability' }, `Dur ${ai.durability}/${ai.maxDurability}`) : null,
        ai.pierce ? h('span', { class: 'chip', title: `Points: one with ${ai.pierce.resist}+ punch gets through; a lighter one needs a margin on the blow, or the armor turns it` }, `Pierce ${ai.pierce.resist}`) : null,
        ai.spd || ai.dex ? h('span', { class: 'chip warn', title: 'Armor slows and stiffens you' }, `SPD −${ai.spd} · DEX −${ai.dex}`) : null,
        sh ? h('span', { class: 'chip', title: `Shield: a block takes ${C.actionCost(c, 'block').ticks} ticks and holds blows up to ${sh.threshold}; durability ${c.shield.durability}/${sh.maxDurability}` }, `Shield ${C.actionCost(c, 'block').ticks} ticks · ${sh.threshold}`) : null),
      editable ? h('div', { class: 'row small muted' }, 'Gear comes from the pack.', tip('Swapping is for town, camp and the quiet before a fight. Pick from a slot\'s list to put something on; "Take off" sends it to the pack.')) : null);
  }

  function statsTab(c) {
    const max = C.maxStamina(c);
    const tile = (a) => {
      const now = C.attr(c, a), cap = C.attrMax(c, a);
      const parts = [`Base ${c.base[a]}`, C.conditioning(c, a) ? `feats +${C.conditioning(c, a)}` : null].filter(Boolean).join(', ');
      return h('div', { class: 'tile' + (now < cap ? ' hurt' : ''), title: `${ATTR_NAME[a]}. ${ATTR_INFO[a]} ${parts}` },
        h('span', { class: 'label' }, a), h('b', { class: 'num' }, now), now < cap ? h('span', { class: 'small muted num' }, `/${cap}`) : null);
    };
    const swing = C.attackOptions(c).find((o) => !o.unarmed && !o.spell);
    const derived = [['Speed', `×${C.spdFactor(c).toFixed(2)}`, 'The SPD factor on every action\'s ticks (SPD 5: ×1).'], ['Move', `${C.pace(c)} sq`, `Squares a stretch of a move covers, for ${G.CONFIG.clock.stretch} ticks (${C.moveTicks(c, 1)} for one square).`],
      ['Blow', swing ? `${swing.ticks}t` : '–', swing ? `${swing.label}: ${swing.ticks} ticks${swing.lead ? `, landing after ${swing.lead}` : ''}.` : 'No weapon blow.'],
      ['Regen', (C.regen(c) >= 0 ? '+' : '') + C.regen(c), 'Stamina regained each beat.'], ['Dmg', (C.strBonus(c) >= 0 ? '+' : '') + C.strBonus(c), 'Strength damage bonus.']];
    return h('div', { class: 'stack' },
      h('div', { class: 'tiles' }, G.CONFIG.attributes.map(tile)),
      h('div', { class: 'tiles small' }, derived.map(([k, v, t]) => h('div', { class: 'tile', title: t }, h('span', { class: 'label' }, k), h('b', { class: 'num' }, v)))),
      woundsPanel(c));
  }

  // Wounds: each one's place, severity and what it does, the boxes filled, bleeding. Shared with the battle screen.
  function woundsPanel(c) {
    const list = C.describeWounds(c);
    return h('div', { class: 'stack tight wounds-panel' },
      h('div', { class: 'row small' }, h('span', { class: 'muted' }, 'Wounds'), h('span', { class: 'num' }, `${C.woundLoad(c)} of ${C.boxes(c)} boxes`),
        C.bleeding(c) ? h('span', { class: 'chip bad' }, `bleeding ${C.bleeding(c)} (${C.bleedLoss(c)} harm a round)`) : null,
        tip(`A wound has a place and a severity (1 to 3). ${C.boxes(c)} boxes of severity and you are down; a severity-3 wound can drop you by itself (CON resists the shock). Down is out of the fight, not dead: struck again, or left bleeding when the fight is lost, you die. WIL lets you act through ${C.grit(c)} point${C.grit(c) === 1 ? '' : 's'} of a place's wounds. Stamina is your breath: blocks, parries and blows spend it, and it comes back every round.`)),
      list.length ? list.map((w) => h('div', { class: 'row small wound-row' }, h('span', { class: 'chip wound-chip' + (w.sev >= 3 ? ' bad' : '') }, `${w.name} ${w.sev}`), h('span', { class: 'muted' }, `${w.kind}${w.bleed ? `, bleeding ${w.bleed}` : ''}${w.does ? `: ${w.does}` : ''}`)))
        : h('div', { class: 'small muted' }, 'Unhurt.'));
  }

  // Feats are trained here too, whenever the party isn't fighting, for no gold (the user, 2026-11-07).
  function featsTab(game, c, editable) {
    const owned = Object.keys(c.feats).filter((id) => D.FEATS[id]);
    const left = C.featBudget(c) - C.featCount(c);
    return h('div', { class: 'stack tight' },
      h('div', { class: 'row spread small' }, h('span', null, `${C.featCount(c)} of ${C.featBudget(c)} feats`), left > 0 && c.side === 'party' ? h('span', { class: 'chip ok' }, `${left} to spend${editable ? ' below' : ' after the fight'}`) : null),
      c.side === 'party' ? h('div', { class: 'small muted' }, `Level ${c.level} · ${c.xp || 0} XP · next at ${World.xpFor(c.level + 1)}`) : null,
      owned.length ? h('div', { class: 'chips' }, owned.map((id) => { const f = D.FEATS[id]; return h('span', { class: 'chip feat' }, f.name + (f.ranks.length > 1 ? ' ' + C.roman(c.feats[id]) : ''), tip(f.effect + (f.auto === false ? ' (No effect in the game yet.)' : ''), f.name)); })) : h('p', { class: 'muted small' }, 'No feats.'),
      UI.FeatTree.pathLine(c),
      c.side === 'party' ? h('details', { class: 'ft-details', open: !!game.ui.sheetTreeOpen, ontoggle: (e) => { game.ui.sheetTreeOpen = e.target.open; } }, h('summary', { class: 'small' }, 'The trees'),
        UI.FeatTree.view({
          c, tree: game.ui.sheetTree || (owned[0] && D.FEATS[owned[0]].tree), sel: game.ui.sheetFeat,
          onTree: (id) => { game.ui.sheetTree = id; game.ui.sheetFeat = null; game.render(); },
          onSel: (id) => { game.ui.sheetFeat = id; game.render(); },
          feats: (t) => Object.values(D.FEATS).filter((f) => f.tree === t.id && (f.auto || game.debug)),
          can: (f) => C.canTakeFeat(c, f.id, true),
          action: editable ? (f) => {
            if (C.rank(c, f.id) >= f.ranks.length) return h('span', { class: 'chip ok' }, 'Mastered');
            if (!G.Town.trainable(c, f.id).ok) return null;
            return h('button', { class: 'primary', disabled: left <= 0, onclick: () => { const r = G.Town.train(game.world, c, f.id); if (!r.ok) toast(r.reason); game.render(); } }, 'Train');
          } : null,
        })) : null,
      (c.spells || []).length ? h('div', { class: 'small' }, h('b', null, 'Spells known: '), c.spells.map((x) => (G.CONFIG.magic.book.spells[x] || { name: x }).name).join(', ')) : null);
  }

  // The skills (skills.yaml), 0–10, each with − and + when o.edit: o.rank(id) the points in it, o.extra(id) what gear and
  // traits add, o.left the points to spend, o.raise(id) / o.lower(id), o.canLower(id) → {ok, reason}. Also creation's.
  function skillGrid(o) {
    const defs = G.Skills.skillDefs();
    const top = (G.CONFIG.skills || {}).max || 10;
    return h('div', { class: 'skills-grid' }, Object.entries(defs).map(([id, s]) => {
      const n = o.rank(id), extra = o.extra ? o.extra(id) : 0;
      const down = o.edit ? o.canLower(id) : { ok: false };
      return h('div', { class: 'skstep' + (n + extra ? ' has' : '') + (s.unused ? ' unused' : ''), title: `${s.blurb}${s.used ? ' ' + s.used : ''}${s.unused ? ' (Nothing uses it yet.)' : ''}` },
        h('span', { class: 'label' }, s.name),
        o.edit ? h('div', { class: 'row stepper' },
          h('button', { class: 'step', disabled: !down.ok, title: down.ok ? null : down.reason, 'aria-label': `Lower ${s.name}`, onclick: () => o.lower(id) }, icon('minus', 10)),
          h('span', { class: 'num val' }, n + extra),
          h('button', { class: 'step', disabled: o.left <= 0 || n >= top, 'aria-label': `Raise ${s.name}`, onclick: () => o.raise(id) }, icon('plus', 10)))
          : h('b', { class: 'num val' }, n + extra));
    }));
  }
  UI.Bits.skillGrid = skillGrid;

  function skillsTab(game, c, editable) {
    const checks = G.Skills.defs();
    const left = C.skillsLeft(c);
    const set = () => game.render();
    return h('div', { class: 'stack tight' },
      h('div', { class: 'row spread small' }, h('span', null, `${C.skillsSpent(c)} of ${C.skillBudget(c)} skill points`),
        h('span', { class: 'row' }, left > 0 && editable ? h('span', { class: 'chip ok' }, `${left} to spend`) : null,
          tip(`0 to ${(G.CONFIG.skills || {}).max || 10}, +1 a rank to the rolls each governs. ${G.CONFIG.skills.start} points at level 1 and ${G.CONFIG.skills.perLevel} a level; spend them whenever you are not fighting. A feat tree's skill opens its tiers: novice 1, apprentice 3, adept 5, expert 7, master 9.`, 'Skills'))),
      skillGrid({ edit: editable, left, rank: (id) => (c.skills || {})[id] || 0, extra: (id) => C.skill(c, id) - ((c.skills || {})[id] || 0),
        canLower: (id) => C.canLowerSkill(c, id), raise: (id) => { C.raiseSkill(c, id); set(); }, lower: (id) => { C.lowerSkill(c, id); set(); } }),
      h('span', { class: 'label' }, 'Checks'),
      h('div', { class: 'chips' }, Object.entries(checks).map(([id, s]) => h('span', { class: 'chip skill' }, s.name, ' ', h('b', { class: 'num' }, (G.Skills.mod(c, id) >= 0 ? '+' : '') + G.Skills.mod(c, id)), tip(s.blurb, s.name)))),
      h('div', { class: 'row small muted' }, 'd10 + this against a target', tip('Easy 6, moderate 8, hard 11, formidable 14.')));
  }

  // What a caster can charge (Charge Item): the gear they wear and hold.
  const chargeable = (c) => [c.armor, c.shield].concat(c.pieces || [], c.weapons || [], c.trinkets || []).filter((x) => x && x.id);
  // The spell book (docs/magic/OVERHAUL.md M3): spells known by school, what each prep takes, the preps carried; out
  // of a fight, Prep makes one from the party's components (a finer one picked for a unit stands in and boosts it).
  function spellsTab(game, o, c, editable) {
    const M = G.Magic;
    const S = G.CONFIG.magic.book;
    const goods = (G.Content.world.items || {}).goods || {};
    const grades = ((G.Content.world.items || {}).components || {}).grades || {};
    const stock = editable ? G.Town.componentStock(game.world) : {};
    const roman = ['', 'I', 'II', 'III', 'IV'];
    o.prepChoice = o.prepChoice || {};
    const carried = M.prepsOf(c);
    const row = (id) => {
      const D = S.spells[id];
      const choice = o.prepChoice[id] || [];
      const plan = M.prepPlan(c, id, stock, choice);
      const have = carried.filter((p) => p.id === id && !p.form).map((p) => `${p.n}${p.boost ? ` (+${p.boost})` : ''}`).join(', ');
      const unit = (u, i) => {
        const fits = Object.keys(stock).filter((g) => G.Items.componentServes(g, u.kind, u.grade) != null);
        const label = `${u.kind}${u.grade > 1 ? ` (${grades[u.grade]})` : ''}`;
        if (plan.use[i] === 'waived') return h('span', { class: 'chip muted', title: 'Thrift waives it' }, `${label}: waived`);
        if (!editable || fits.length < 2) return h('span', { class: 'chip' + (plan.use[i] ? '' : ' warn') }, plan.use[i] ? (goods[plan.use[i]] || {}).name || label : label);
        return h('select', { 'aria-label': `${D.name}: ${label}`, onchange: (e) => { const ch = (o.prepChoice[id] || []).slice(); ch[i] = e.target.value; o.prepChoice[id] = ch; game.render(); } },
          fits.map((g) => { const b = G.Items.componentServes(g, u.kind, u.grade); return h('option', { value: g, selected: plan.use[i] === g }, `${goods[g].name} ×${stock[g]}${b ? ` (+${b})` : ''}`); }));
      };
      return h('div', { class: 'stack tight', style: { borderTop: '1px solid var(--line, #8884)', paddingTop: '4px' } },
        h('div', { class: 'row spread small' },
          h('span', null, h('b', null, D.name), ` · ${roman[D.tier]}${D.signature ? ' · signature' : ''} · ${plan.minutes} min`),
          h('span', { class: 'row' }, h('span', { class: 'num muted' }, have ? `carried ${have}` : 'none carried'),
            editable ? h('button', { class: 'small primary', disabled: plan.short.length > 0, title: plan.short.length ? `Short of ${plan.short.join(', ')}` : `Prep one${plan.boost ? ` (+${plan.boost})` : ''}: ${plan.minutes} minutes`,
              onclick: () => { const r = G.Town.prep(game.world, c, id, o.prepChoice[id], 1); toast(r.ok ? r.lines[0] : r.reason); game.render(); } }, plan.boost ? `Prep +${plan.boost}` : 'Prep') : null,
            // Charge Item (M6): charges of this spell into a carried item.
            editable && M.chargeRoom(c) ? h('select', { class: 'small', 'aria-label': `Charge an item with ${D.name}`, onchange: (e) => { const it = chargeable(c).find((x) => x.id === e.target.value); if (!it) return; const r = G.Town.chargeItem(game.world, c, it, id); toast(r.ok ? r.lines[0] : r.reason); game.render(); } },
              [h('option', { value: '' }, `Charge ×${M.chargeRoom(c)}…`)].concat(chargeable(c).map((it) => h('option', { value: it.id }, `${G.Items.itemName(it)}${it.charged ? ` (has ${it.charged.n})` : ''}`)))) : null,
            // Bind Item (M8): this spell into a carried item for good.
            editable && C.rank(c, 'bind_item') ? h('select', { class: 'small', 'aria-label': `Bind ${D.name} into an item`, onchange: (e) => { const it = chargeable(c).find((x) => x.id === e.target.value); if (!it) return; const r = G.Town.bindItem(game.world, c, it, id); toast(r.ok ? r.lines[0] : r.reason); game.render(); } },
              [h('option', { value: '' }, 'Bind into…')].concat(chargeable(c).map((it) => h('option', { value: it.id }, `${G.Items.itemName(it)}${it.bound ? ` (bound: ${(S.spells[it.bound.spell] || {}).name})` : ''}`)))) : null,
            // General preps (M6): a potion, scroll or talisman, at the form's cost.
            editable ? Object.entries(G.CONFIG.magic.forms || {}).filter(([f]) => !M.cannotForm(c, id, f)).map(([f, F]) => {
              const fp = M.prepPlan(c, id, stock, o.prepChoice[id], f);
              return h('button', { class: 'small', disabled: fp.short.length > 0, title: fp.short.length ? `Short of ${fp.short.join(', ')}` : `Make a ${F.name.toLowerCase()} for anyone to use: ${fp.minutes} minutes, ${F.cost}× components`,
                onclick: () => { const r = G.Town.prep(game.world, c, id, o.prepChoice[id], 1, f); toast(r.ok ? r.lines[0] : r.reason); game.render(); } }, F.name);
            }) : null)),
        h('div', { class: 'chips small' }, plan.units.map(unit)));
    };
    const known = M.known(c);
    // Potions, scrolls and talismans carried: anyone uses them; hand one to another member.
    const forms = carried.filter((p) => p.form);
    const others = editable ? World.party(game.world).filter((x) => x.id !== c.id && !x.status.dead) : [];
    const formRow = (p) => h('div', { class: 'row spread small' },
      h('span', null, `${G.CONFIG.magic.forms[p.form].name} of ${S.spells[p.id].name}${p.boost ? ` +${p.boost}` : ''} ×${p.n}`),
      others.length ? h('select', { 'aria-label': 'Give to', onchange: (e) => { const to = game.world.chars[e.target.value]; if (!to) return; const r = G.Town.givePrep(game.world, c, to, p.key); toast(r.ok ? `${to.name} takes it.` : r.reason); game.render(); } },
        [h('option', { value: '' }, 'Give to…')].concat(others.map((x) => h('option', { value: x.id }, x.name)))) : null);
    // Laying magic on the map (M7): a prepped rune or ward, or a circle, where the party stands.
    const L = G.CONFIG.magic.lay;
    const lays = editable && game.world.explore ? Object.entries(L.kinds).filter(([, K]) => C.rank(c, K.feat)).map(([kind, K]) => {
      const go = (key) => { const r = G.Town.lay(game.world, c, kind, key); toast(r.ok ? r.lines[0] : r.reason); game.render(); };
      if (!K.shape) return h('button', { class: 'small', title: `${K.units.join(', ')}; ${K.minutes} minutes`, onclick: () => go(null) }, `Lay ${K.name.toLowerCase()}`);
      const mine = carried.filter((p) => !p.form && S.spells[p.id].shape === K.shape);
      return mine.length ? h('select', { class: 'small', 'aria-label': `Lay a ${K.name.toLowerCase()}`, onchange: (e) => e.target.value && go(e.target.value) },
        [h('option', { value: '' }, `Lay ${K.name.toLowerCase()}…`)].concat(mine.map((p) => h('option', { value: p.key }, `${S.spells[p.id].name}${p.boost ? ` +${p.boost}` : ''}`)))) : null;
    }).filter(Boolean) : [];
    const laid = editable ? G.Town.laidHere(game.world).filter((l) => l.owner === c.id) : [];
    return h('div', { class: 'stack tight' },
      lays.length ? h('div', { class: 'row wrap small' }, h('span', { class: 'label' }, 'Lay here'), lays) : null,
      laid.length ? h('p', { class: 'small muted' }, `Laid: ${laid.map((l) => `${L.kinds[l.kind].name.toLowerCase()}${l.spell ? ` (${S.spells[l.spell].name})` : ''} at ${l.place} ${l.x},${l.y}`).join('; ')}`) : null,
      forms.length ? h('div', { class: 'stack tight' }, h('span', { class: 'label' }, 'Potions, scrolls, talismans'), forms.map(formRow)) : null,
      h('div', { class: 'row spread small' }, h('span', null, `${known.length} spells known · ${carried.reduce((t, p) => t + p.n, 0)} preps carried`),
        tip('A prep is one casting made ready from components, out of a fight; only its maker casts it. Time and components rise with the tier. A finer component of the asked kind stands in and boosts the spell (+magnitude, +beats).', 'Preps')),
      w0(game) ? h('p', { class: 'small muted' }, 'Prep when the fight is over.') : null,
      Object.entries(S.schools).map(([sid, sname]) => {
        const mine = known.filter((id) => S.spells[id].school === sid);
        return mine.length ? h('div', { class: 'stack tight' }, h('span', { class: 'label' }, sname), mine.map(row)) : null;
      }));
  }
  const w0 = (game) => !!game.world.battle;

  // The action bar (docs/melee/ACTION-BAR.md): the hero's 10 slots; tap one, then a symbol below. Set in a fight too
  // (a slot's right-click or long-press).
  function barTab(game, o, c) {
    const AB = G.ActionBar, P = UI.Views.battleParts, bar = AB.barOf(c), w = game.world;
    const pick = o.barPick == null ? 0 : o.barPick;
    const redraw = () => { game.save && game.save(); game.openOverlay('sheet', o); };
    return h('div', { class: 'stack' },
      h('p', { class: 'small muted' }, 'Tap a slot, then a symbol. Keys 1-9 and 0 in a fight.'),
      h('div', { class: 'ab-sheet-bar', role: 'group', 'aria-label': 'Action bar' }, bar.map((ref, i) => h('button', {
        class: 'ab-slot' + (i === pick ? ' picking on' : '') + (ref ? '' : ' empty'), type: 'button', 'aria-label': `Slot ${i === 9 ? 0 : i + 1}: ${ref ? P.slotName(ref) : 'empty'}`, title: ref ? P.slotName(ref) : 'Empty',
        onclick: () => { o.barPick = i; redraw(); } }, h('span', { class: 'key' }, i === 9 ? '0' : String(i + 1)), ref && UI.actionIcon ? UI.actionIcon(ref, 24) : null))),
      h('label', { class: 'inline small' }, h('input', { type: 'checkbox', checked: !!w.settings.barLabels, onchange: (e) => { w.settings.barLabels = e.target.checked; redraw(); } }), ' Words under symbols'),
      P.barPalette(c, w.pack && w.pack.goods, (ref) => { AB.set(c, pick, ref); o.barPick = Math.min(9, pick + 1); redraw(); }, (k) => { AB.usePreset(c, k); redraw(); }, `Slot ${pick === 9 ? 0 : pick + 1}: ${bar[pick] ? P.slotName(bar[pick]) : 'empty'}`));
  }

  // A hero's own beast and watcher (game/companions.js): with them, or sent off till called.
  function companionRow(game, o, c, editable) {
    const K = G.Companions, W = K && K.watcher(c, true), b = c.companion, rows = [];
    if (b && b.own) rows.push(['beast', b.name, UI.Sprites.portrait(b, 28), b.status.dead]);
    if (W) rows.push(['familiar', W.name, UI.Sprites.portrait({ side: 'foe', monster: W.id, sprite: { art: W.art }, name: W.name }, 28), false]);
    if (!rows.length) return null;
    return h('div', { class: 'row small companions' }, rows.map(([kind, name, face, down]) => {
      const off = K.away(c, kind);
      return h('span', { class: 'row' }, face, h('span', null, name),
        down ? h('span', { class: 'chip warn' }, 'Down') : h('button', { class: 'small', disabled: !editable, 'data-call': kind, onclick: () => { K.call(c, kind, off); if (game.save) game.save(); game.openOverlay('sheet', o); game.render(); } }, off ? 'Call' : 'Send off'));
    }));
  }

  UI.Overlays.sheet = function (game, o) {
    const w = game.world;
    const members = World.party(w);
    const foe = w.battle && w.battle.foes[o.id];
    const c = w.chars[o.id] || foe || members[0];
    o.id = c.id;
    const mine = !foe && c.side === 'party';
    const tab = o.tab || 'gear';
    const close = () => game.closeOverlay();
    const editable = mine && !w.battle;
    const max = C.maxStamina(c);
    const tabBtn = (id, label) => h('button', { class: `tab ${tab === id ? 'active' : ''}`, onclick: () => { o.tab = id; game.openOverlay('sheet', o); } }, label);
    const L = UI.Sprites.look(c);
    const enc = w.battle && w.battle.enc;
    const apLine = enc && enc.clock && enc.clock[c.id] != null ? `ready in ${G.Combat.ahead(enc, c.id)} ticks` : null;
    const body = tab === 'bar' ? barTab(game, o, c) : tab === 'gear' ? gearTab(game, o, c, editable) : tab === 'stats' ? statsTab(c) : tab === 'feats' ? featsTab(game, c, editable) : tab === 'skills' ? skillsTab(game, c, editable) : tab === 'spells' ? spellsTab(game, o, c, editable)
      : h('textarea', { 'aria-label': 'Notes', value: c.notes || '', placeholder: 'Notes about this character', onchange: (e) => { c.notes = e.target.value; } });
    const tabs = ['gear', 'Gear', 'stats', 'Stats', 'feats', 'Feats', 'skills', 'Skills'].concat(mine && ((c.spells || []).length || G.Magic.prepsOf(c).some((p) => p.form)) ? ['spells', 'Spells'] : [], mine && G.ActionBar ? ['bar', 'Bar'] : [], mine ? ['notes', 'Notes'] : []);
    const tabList = []; for (let i = 0; i < tabs.length; i += 2) tabList.push(tabBtn(tabs[i], tabs[i + 1]));
    return h('div', { class: 'modal game-modal sheet-pop', role: 'dialog', 'aria-modal': 'true', 'aria-label': c.name, onclick: (e) => e.stopPropagation() },
      h('div', { class: 'sheet-top' },
        mine ? h('div', { class: 'switcher' }, members.map((m) => h('button', { class: `sw ${m.id === c.id ? 'selected' : ''} ${m.status.dead ? 'down' : ''}`, title: m.name, onclick: () => { o.id = m.id; game.openOverlay('sheet', o); } }, UI.Art.portrait(m, 30)))) : h('span'),
        ibtn('close', 'Close', close, { size: 14 })),
      h('div', { class: 'sheet-head' },
        h('div', { class: 'alcove' }, UI.Sprites.figure(c, 5), L.tint ? null : null),
        h('div', { class: 'stack tight grow' },
          h('span', { class: 'label' }, `${mine ? 'Party' : 'Foe'} · level ${c.level}${c.faction && !mine ? ' · ' + c.faction : ''}`),
          h('h2', null, c.name),
          h('div', { class: 'row small' }, h('span', { class: 'num', title: c.weary ? `Wearied: ${C.freshStamina(c)} after a long rest` : null }, `Stamina ${c.stamina}/${max}${c.weary ? ` (−${c.weary} weary)` : ''}`), apLine ? h('span', { class: 'num muted' }, apLine) : null, h('span', { class: 'num' }, `CON ${C.attr(c, 'CON')}/${C.attrMax(c, 'CON')}`)),
          bar(c.stamina, max),
          UI.Cards.statusChips(c).length ? h('div', { class: 'chips' }, UI.Cards.statusChips(c)) : null,
          mine ? companionRow(game, o, c, editable) : null,
          foe && foe.monster && G.Enemies.MONSTERS[foe.monster] && G.Enemies.MONSTERS[foe.monster].blurb ? h('p', { class: 'small muted' }, G.Enemies.MONSTERS[foe.monster].blurb) : null)),
      h('div', { class: 'tabs' }, tabList),
      h('div', { class: 'sheet-body' }, body));
  };
})(globalThis.BBB);
