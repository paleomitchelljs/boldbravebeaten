/*
 * Characters: creation, feats, and every derived number the sheet and the
 * combat engine need (effective attributes, stamina, costs in ticks, damage).
 */
(function (G) {
  'use strict';
  const CONFIG = G.CONFIG;
  const { FEATS, TREES, WEAPONS, MOTIONS, ACTIONS, ARMOR } = G.DATA;
  const Items = G.Items;
  const ATTRS = CONFIG.attributes;

  // ---- Creation ----------------------------------------------------------
  function newCharacter(opts) {
    opts = opts || {};
    const base = {};
    ATTRS.forEach((a) => (base[a] = 5));
    const c = {
      id: Items.uid('chr'),
      name: opts.name || 'New adventurer',
      side: opts.side || 'party',
      level: 1,
      bonusFeats: 0,
      control: opts.side === 'enemy' ? 'auto' : 'manual',
      notes: '',
      base: Object.assign(base, opts.base || {}),
      wounds: [], // CONFIG.wounds: { place, sev, kind, bleed, pts }
      stamina: 0,
      feats: {},
      skills: {}, // skills.yaml: id → rank 0–10
      armor: null,
      pieces: [],
      shield: null,
      weapons: [],
      wield: null,
      sidearm: null,
      offhand: null, // a parrying dagger held in the off hand
      inventory: { bandages: 2, gold: 10, arrows: 0, bodkins: 0, items: [], components: {}, potions: {} },
      prepared: [], // rituals laid in advance (Ritual.applyPrepared at the next fight)
      spells: [], // spells known (spells.yaml ids)
      preps: {}, // castings made ready, by key (Magic.addPrep): only their maker casts them
      status: freshStatus(),
    };
    if (opts.starterGear !== false) {
      // Philosophy: everyone starts in padded armor with a wooden shield.
      c.armor = Items.makeArmor('padded', 'full', 'average');
      c.shield = Items.makeShield('round', 'wood', 'average');
      const club = Items.makeWeapon('club', 'average');
      const dagger = Items.makeWeapon('dagger', 'average');
      c.weapons.push(club, dagger);
      c.wield = club.id;
      c.sidearm = dagger.id;
    }
    c.stamina = maxStamina(c);
    return c;
  }

  function freshStatus() {
    return { prone: false, grapple: null, webbed: 0, unconscious: false, collapsed: null, down: false, dead: false, dropped: [], conds: [] };
  }

  // Worn pieces cover only places the body has (CONFIG.locations.order), and no two the same place: a piece that
  // overlaps one worn before it (the torso piece first) comes off into the pack, as does one left covering nothing.
  function normalizePieces(c) {
    const L = CONFIG.locations;
    if (!L) return;
    const taken = new Set();
    const keep = (p) => {
      if (Array.isArray(p.covers)) p.covers = p.covers.filter((l) => L.order.includes(l));
      const cv = Items.coversOf(p);
      if (!cv.length || cv.some((l) => taken.has(l))) return false;
      cv.forEach((l) => taken.add(l));
      return true;
    };
    if (c.armor && !keep(c.armor)) { c.inventory.items.push(c.armor); c.armor = null; }
    c.pieces = c.pieces.filter((p) => {
      if (!p || p === c.armor) return !!p;
      if (keep(p)) return true;
      c.inventory.items.push(p);
      return false;
    });
  }

  // Fill in whatever a character lacks (an old save, a hand-made one). Changes of shape between versions are not
  // here: they are steps in src/game/save.js, run before this.
  function normalize(c) {
    c.status = Object.assign(freshStatus(), c.status || {});
    if (!Array.isArray(c.status.dropped)) c.status.dropped = [];
    delete c.status.windUp; // the old wind-up (step F: an action's lead)
    c.base = c.base || {};
    ATTRS.forEach((a) => {
      if (c.base[a] == null) c.base[a] = 5;
    });
    c.feats = c.feats || {};
    c.skills = c.skills || {};
    c.weapons = c.weapons || [];
    if (!Array.isArray(c.pieces)) c.pieces = [];
    for (const it of [c.armor, c.shield].concat(c.pieces, c.weapons)) if (it) Items.normalizeItem(it);
    c.inventory = Object.assign({ bandages: 0, gold: 0, arrows: 0, bodkins: 0, items: [], components: {}, potions: {} }, c.inventory || {});
    normalizePieces(c);
    if (!Array.isArray(c.wounds)) c.wounds = [];
    if (c.offhand === undefined) c.offhand = null;
    c.inventory = Object.assign({ bandages: 0, gold: 0, arrows: 0, bodkins: 0, items: [], components: {}, potions: {} }, c.inventory || {});
    if (!c.inventory.components) c.inventory.components = {};
    if (!c.prepared) c.prepared = [];
    c.spells = c.spells || [];
    if (!c.preps) c.preps = {};
    if (c.level == null) c.level = 1;
    if (c.bonusFeats == null) c.bonusFeats = 0;
    // Worn things carry the slot they are in (`at`): a type two slots take (rings, earrings) fills the first free one.
    const worn = ((CONFIG.game || {}).wornSlots) || [];
    for (const t of c.trinkets || []) {
      if (t.at) continue;
      const fits = worn.filter((w) => w.takes === t.slot).map((w) => w.id);
      t.at = fits.find((id) => !(c.trinkets || []).some((x) => x.at === id)) || fits[0] || t.slot;
    }
    return c;
  }

  // ---- Grapples -----------------------------------------------------------
  // One link per fighter: status.grapple = { partner, level: clinch | hold | pin, role: mutual | holder | held },
  // or null. Only Combat.setGrapple writes it, to both fighters at once.
  function grapple(c) {
    return (c.status && c.status.grapple) || null;
  }
  function holding(c) {
    const L = grapple(c);
    return L && L.role === 'holder' ? L.partner : null;
  }
  function isHeld(c) {
    const L = grapple(c);
    return !!L && L.role === 'held';
  }
  function isPinned(c) {
    const L = grapple(c);
    return !!L && L.role === 'held' && L.level === 'pin';
  }
  function inClinch(c) {
    const L = grapple(c);
    return !!L && L.level === 'clinch';
  }

  // ---- Feats -------------------------------------------------------------
  function rank(c, id) {
    return (c.feats && c.feats[id]) || 0;
  }

  // ---- Skills (skills.yaml; CONFIG.skills) ------------------------------------------------------------------------
  // A skill's rank: points put in it, + what worn gear and a monster's traits add (effects {skills: {id: n}}).
  function skill(c, id) {
    if (!c) return 0;
    return ((c.skills && c.skills[id]) || 0) + G.Effects.sum(c, 'skills', id);
  }

  // Skill points: CONFIG.skills.start at level 1, perLevel more each level after (+ bonusSkills).
  function skillBudget(c) {
    const K = CONFIG.skills || {};
    return (K.start || 0) + Math.max(0, (c.level || 1) - 1) * (K.perLevel || 0) + (c.bonusSkills || 0);
  }
  function skillsSpent(c) {
    let n = 0;
    for (const id in c.skills || {}) n += c.skills[id];
    return n;
  }
  function skillsLeft(c) {
    return skillBudget(c) - skillsSpent(c);
  }
  // Points go in one at a time, up to CONFIG.skills.max; out again only if no feat held needs them.
  function canRaiseSkill(c, id) {
    if (!skillDefs()[id]) return { ok: false, reason: 'Unknown skill' };
    if (((c.skills || {})[id] || 0) >= (CONFIG.skills.max || 10)) return { ok: false, reason: 'At the top' };
    if (skillsLeft(c) <= 0) return { ok: false, reason: 'No points left' };
    return { ok: true };
  }
  function canLowerSkill(c, id) {
    if (!((c.skills || {})[id] > 0)) return { ok: false, reason: 'None to take back' };
    const probe = Object.assign({}, c, { skills: Object.assign({}, c.skills, { [id]: c.skills[id] - 1 }) });
    for (const f in c.feats) {
      const q = Object.assign({}, probe, { feats: Object.assign({}, c.feats, { [f]: c.feats[f] - 1 }) });
      if (!canTakeFeat(q, f, true).ok) return { ok: false, reason: `${FEATS[f].name} needs it` };
    }
    return { ok: true };
  }
  function raiseSkill(c, id) {
    c.skills = c.skills || {};
    c.skills[id] = (c.skills[id] || 0) + 1;
  }
  function lowerSkill(c, id) {
    c.skills[id] -= 1;
    if (c.skills[id] <= 0) delete c.skills[id];
  }
  const skillDefs = () => ((G.Content && G.Content.world && G.Content.world.skills && G.Content.world.skills.skills) || {});

  // The skill a blow is struck with: Ranged for a shot, Arcane for a spell, Melee for the rest.
  function attackSkill(c, o) {
    if (o && o.spell) return skill(c, 'arcane');
    if (o && o.ranged) return skill(c, 'ranged');
    return skill(c, 'melee');
  }
  // The skill a defence is made with: a parry Melee, a dodge Evasion + Anticipation, a block Block.
  function defenseSkill(c, kind) {
    if (kind === 'parry' || kind === 'offParry') return skill(c, 'melee');
    if (kind === 'dodge') return skill(c, 'evasion') + skill(c, 'anticipation');
    if (kind === 'block' || kind === 'cover') return skill(c, 'block');
    return 0;
  }

  // The skill that unlocks a feat (its branch's, else its tree's), or null.
  function featSkill(f) {
    const t = TREES.find((x) => x.id === f.tree);
    if (!t) return null;
    const b = f.branch && (t.branches || []).find((x) => x.id === f.branch);
    return (b && b.skill) || t.skill || null;
  }

  function featCount(c) {
    let n = 0;
    for (const id in c.feats) n += c.feats[id];
    return n;
  }

  function featBudget(c) {
    return CONFIG.startingFeats + (c.level - 1) * CONFIG.featsPerLevel + (c.bonusFeats || 0);
  }

  function treeCount(c, treeId) {
    let n = 0;
    for (const id in c.feats) if (FEATS[id] && FEATS[id].tree === treeId) n += c.feats[id];
    return n;
  }

  // Feats that count toward a tree's tier (trees in the same tier group count together).
  function tierCount(c, treeId) {
    const groups = CONFIG.featTierGroups || {};
    const g = groups[treeId];
    if (!g) return treeCount(c, treeId);
    let n = 0;
    for (const t in groups) if (groups[t] === g) n += treeCount(c, t);
    return n;
  }

  function tierName(count) {
    const t = CONFIG.tierThresholds;
    let name = 'novice';
    for (const k of Object.keys(t)) if (count >= t[k]) name = k;
    return name;
  }

  // "feat:rank", or "skill:id:rank" (a skill at that rank or more).
  function parseReq(s) {
    const p = String(s).split(':');
    if (p[0] === 'skill') return { skill: p[1], rank: Number(p[2] || 1) };
    return { id: p[0], rank: Number(p[1] || 1) };
  }
  function reqMet(c, s) {
    const r = parseReq(s);
    return r.skill ? skill(c, r.skill) >= r.rank : rank(c, r.id) >= r.rank;
  }

  function reqText(group) {
    return group
      .map((s) => {
        const r = parseReq(s);
        if (r.skill) return `${(skillDefs()[r.skill] || {}).name || r.skill} ${r.rank}`;
        const f = FEATS[r.id];
        const name = f ? f.name : r.id;
        return f && f.ranks.length > 1 ? name + ' ' + roman(r.rank) : name;
      })
      .join(' or ');
  }

  function roman(n) {
    return ['', 'I', 'II', 'III', 'IV', 'V'][n] || String(n);
  }

  // Can the character take the next rank of this feat?
  function canTakeFeat(c, id, ignoreBudget) {
    const f = FEATS[id];
    if (!f) return { ok: false, reason: 'Unknown feat' };
    const have = rank(c, id);
    if (have >= f.ranks.length) return { ok: false, reason: 'Max rank' };
    if (!ignoreBudget && featCount(c) >= featBudget(c)) return { ok: false, reason: 'No feats left' };
    const needTier = f.ranks[have];
    // A tree with a skill: the tier needs that many ranks in it (CONFIG.skills.tiers). Without: feats in the tree.
    const sk = featSkill(f);
    if (sk) {
      const need = CONFIG.skills.tiers[needTier] || 0;
      if (skill(c, sk) < need) return { ok: false, reason: `Needs ${(skillDefs()[sk] || {}).name || sk} ${need} (${needTier})` };
    } else if (tierCount(c, f.tree) < CONFIG.tierThresholds[needTier]) {
      return { ok: false, reason: `Needs ${needTier} tier (${CONFIG.tierThresholds[needTier]} feats in tree)` };
    }
    for (const group of f.requires) {
      if (!group.some((s) => reqMet(c, s))) {
        return { ok: false, reason: 'Requires ' + reqText(group) };
      }
    }
    const rival = closedBy(c, id);
    if (rival) return { ok: false, closed: true, reason: `Closed: ${FEATS[rival].name} is this tree's capstone for them` };
    return { ok: true };
  }

  // One capstone to a tree (feats.yaml): the capstone already held that closes this one, if any.
  function closedBy(c, id) {
    const f = FEATS[id];
    if (!f || !f.capstone || rank(c, id)) return null;
    for (const o in c.feats) if (o !== id && FEATS[o] && FEATS[o].capstone && FEATS[o].tree === f.tree && c.feats[o] > 0) return o;
    return null;
  }

  // Removing a rank must not break the prerequisites or tiers of other feats.
  function canRemoveFeat(c, id) {
    if (!rank(c, id)) return { ok: false, reason: 'Not taken' };
    const test = JSON.parse(JSON.stringify(c));
    test.feats[id] -= 1;
    if (!test.feats[id]) delete test.feats[id];
    for (const other in test.feats) {
      const f = FEATS[other];
      const r = test.feats[other];
      // Re-check every held rank by rebuilding it.
      const probe = JSON.parse(JSON.stringify(test));
      probe.feats[other] = r - 1;
      if (!probe.feats[other]) delete probe.feats[other];
      // The tier check for this rank should count the tree without this rank.
      const chk = canTakeFeat(probe, other, true);
      if (!chk.ok) return { ok: false, reason: `${f.name} depends on it` };
    }
    return { ok: true };
  }

  function addFeat(c, id) {
    c.feats[id] = rank(c, id) + 1;
  }

  function removeFeat(c, id) {
    c.feats[id] = rank(c, id) - 1;
    if (c.feats[id] <= 0) delete c.feats[id];
  }

  // ---- Attributes --------------------------------------------------------
  // The feat that raises each attribute (its id kept: this is asked thousands of times a turn).
  const conditions = {};
  function conditioning(c, attr) {
    let id = conditions[attr];
    if (!id || !FEATS[id] || FEATS[id].attr !== attr) id = conditions[attr] = Object.keys(FEATS).find((k) => FEATS[k].attr === attr) || null;
    return id ? Math.min(CONFIG.conditioningCap, rank(c, id)) : 0;
  }

  // Natural attribute: base + Conditioning + gear, and conditions (enfeebled, deft, resolute…) on all but CON.
  function attr(c, a) {
    const cond = a !== 'CON' && G.Conditions ? G.Conditions.attrMod(c, a) : 0;
    return Math.max(0, c.base[a] + conditioning(c, a) + trinketMod(c, a) + cond);
  }

  function attrMax(c, a) {
    return c.base[a] + conditioning(c, a) + trinketMod(c, a);
  }

  // ---- Gear effects (PROVISIONAL, magic items) ---------------------------------------------
  // What worn and wielded things do beyond their stats. Sources: worn items (c.trinkets: rings, a
  // cape, boots…; each { attrs, ticks, effects }), and the enchantments (enchantments.yaml `effects`) on
  // the armor, a ready shield and the weapons in hand. Effect keys (all optional):
  //   attrs {STR: 1}   ticks (added to every action)   costMult (× every action's ticks)   regen   stamina (max)   sp
  //   mag {elem: n, '*': n} (spell magnitude)   init   hit (to beat a defence)   move (squares per move)
  //   resist {fire: 0.5} (× harm of that damage keyword: damageMult)   aura {radius, stamina, cond, element, mag}
  //   retaliate {elem, mag} (an element's blow at whoever lands a melee blow on the wearer)
  //   standing (parley disposition with everyone)   standingWith {faction: n}   heal (extra points a long rest)
  function gearSources(c) {
    const out = [];
    if (!(c.trinkets && c.trinkets.length) && !hasEnchantments(c)) return out;
    for (const t of c.trinkets || []) {
      const e = Object.assign({}, t.effects || {});
      if (t.attrs) e.attrs = Object.assign({}, t.attrs, e.attrs || {});
      if (t.ticks) e.ticks = (e.ticks || 0) + t.ticks;
      out.push({ item: t, effects: e });
    }
    const ench = (it) => { for (const x of Items.enchantsOf(it)) if (x.effects) out.push({ item: it, effects: x.effects }); };
    for (const p of armorPieces(c)) if (p.durability > 0) ench(p);
    if (c.shield && c.shield.durability > 0) ench(c.shield);
    const w = wieldedWeapon(c), off = offhandWeapon(c);
    if (w) ench(w);
    if (off) ench(off);
    return out;
  }

  function hasEnchantments(c) {
    if (armorPieces(c).some((p) => p.enchantments) || (c.shield && c.shield.enchantments)) return true;
    for (const w of c.weapons || []) if (w.enchantments) return true;
    return false;
  }

  // The sum of a numeric effect over gear alone. Most readers ask G.Effects (traits, gear and conditions together);
  // gear's attrs come here because they raise an attribute's maximum, which a condition does not.
  function gearSum(c, key, sub) {
    let n = 0;
    for (const s of gearSources(c)) {
      const v = s.effects[key];
      if (v == null) continue;
      n += sub != null ? (typeof v === 'object' ? v[sub] || 0 : 0) : typeof v === 'number' ? v : 0;
    }
    return n;
  }

  // Damage keywords: every kind of harm has one. P, S and B for a blow's point, edge and weight; a spell element's
  // name (fire, frost, mind, life, venom…) for magic and what it leaves behind. One map, `resist`, scales any of
  // them: a monster's traits, worn gear and conditions (a frost ward) all multiply (0 is immune, 1.5 a weakness).
  function damageMult(c, type) {
    return type ? G.Effects.mult(c, 'resist', type) : 1;
  }

  function trinketMod(c, a) {
    return gearSum(c, 'attrs', a);
  }

  // A weapon's own enchantments: what its blows carry (enchantments.yaml `strike`) and how many ticks it
  // takes off every action made with it (`ticksLess`).
  function weaponStrike(w) {
    const out = {};
    for (const x of Items.enchantsOf(w)) if (x.strike) for (const [k, v] of Object.entries(x.strike)) out[k] = Array.isArray(v) ? (out[k] || []).concat(v) : v;
    return out;
  }

  function weaponTicksLess(w) {
    return w ? Items.enchantsOf(w).reduce((n, x) => n + (x.ticksLess || 0), 0) : 0;
  }

  // ---- Armor & shield ----------------------------------------------------
  // Armor is pieces (CONFIG.locations): c.armor is the piece over the torso (or the only one), c.pieces any
  // others (a helm, greaves). Each covers locations no other piece does.
  function armorPieces(c) {
    const out = c.armor ? [c.armor] : [];
    for (const p of c.pieces || []) if (p && p !== c.armor) out.push(p);
    return out;
  }

  // The piece over a location, or null (bare).
  function armorAt(c, loc) {
    for (const p of armorPieces(c)) if (Items.coversOf(p).includes(loc)) return p;
    return null;
  }

  // True when every location has the same piece (a full harness) or none (bare, or a monster's hide):
  // then where a blow lands changes nothing and no location is rolled.
  function armorUniform(c) {
    const L = CONFIG.locations;
    if (!L) return true;
    const first = armorAt(c, L.order[0]);
    return L.order.every((l) => armorAt(c, l) === first);
  }

  const NO_ARMOR = { type: 'none', mit: { P: 0, S: 0, B: 0 }, effMit: { P: 0, S: 0, B: 0 }, spd: 0, dex: 0, stamina: 0, regen: 0, standUp: 0, durability: 0, maxDurability: 0, pierce: null, transmit: 1, cutThrough: null, dissipate: null, metal: false, material: null, piece: null };

  // Feats that lighten a type of armor, on the penalties of every piece of that type together.
  function armorFeats(c, type, p) {
    let { spd, dex, stamina } = p;
    if ((type === 'padded' || type === 'leather') && rank(c, 'light_armor_training')) {
      spd = Math.floor(spd / 2 * 10) / 10;
      dex = Math.floor(dex / 2 * 10) / 10;
    }
    if (type === 'mail') {
      spd = Math.max(0, spd - rank(c, 'mail_mobility'));
      dex = Math.max(0, dex - rank(c, 'mail_mobility'));
      if (rank(c, 'mail_endurance')) stamina = 0;
    }
    if (type === 'plate') {
      spd = Math.max(0, spd - rank(c, 'plate_mobility'));
      dex = Math.max(0, dex - rank(c, 'plate_mobility'));
      stamina = Math.max(0, stamina - rank(c, 'plate_endurance'));
    }
    // The Armor skill: each rank takes CONFIG.skills.armorPerRank off what is left.
    const k = Math.max(0, 1 - skill(c, 'armor') * ((CONFIG.skills && CONFIG.skills.armorPerRank) || 0));
    const r1 = (x) => Math.round(x * k * 10) / 10;
    return { spd: r1(spd), dex: r1(dex), stamina: r1(stamina) };
  }

  // What one piece does where it is: mitigation (fading as it wears), the point-in-armor numbers.
  function pieceInfo(c, a) {
    if (!a) return NO_ARMOR;
    const b = Items.armorBase(a);
    const pen = armorFeats(c, a.type, b);
    const frac = b.maxDurability ? Math.min(1, Math.max(0, a.durability) / b.maxDurability) : 0;
    const effMit = {};
    const fl = CONFIG.durabilityMitigationFloor || 0;
    const scale = a.durability <= 0 ? 0 : fl + (1 - fl) * frac;
    for (const k of ['P', 'S', 'B']) effMit[k] = Math.round(b.mit[k] * scale);
    return {
      type: a.type, mit: b.mit, effMit, spd: pen.spd, dex: pen.dex, stamina: pen.stamina, regen: b.regen, standUp: b.standUp,
      durability: a.durability, maxDurability: b.maxDurability,
      pierce: b.pierce, metal: b.metal, material: b.material, transmit: b.transmit,
      cutThrough: b.cutThrough != null ? b.cutThrough * scale : null, // a worn coat gives way to a cut sooner
      // Like mitigation, it fades as the armor wears.
      dissipate: { glancing: b.dissipate.glancing * scale, crushing: b.dissipate.crushing * scale },
      piece: a, covers: b.covers, share: b.share,
    };
  }

  // armorInfo(c, loc): the piece over that location. armorInfo(c): the piece over the torso (or the only one),
  // with the penalties (SPD, DEX, stamina, regen, standing up) of everything worn: each piece carries its
  // share of its type's, and the feats for a type apply to all its pieces at once.
  function armorInfo(c, loc) {
    if (loc) return pieceInfo(c, armorAt(c, loc));
    const pieces = armorPieces(c);
    if (pieces.length <= 1) return pieceInfo(c, pieces[0] || null);
    const out = Object.assign({}, pieceInfo(c, armorAt(c, 'torso') || pieces[0]));
    const byType = {};
    let regen = 0, standUp = 0;
    for (const p of pieces) {
      const b = Items.armorBase(p);
      const t = byType[p.type] || (byType[p.type] = { spd: 0, dex: 0, stamina: 0 });
      t.spd += b.spd; t.dex += b.dex; t.stamina += b.stamina;
      regen += b.regen;
      standUp += b.standUp * b.share;
    }
    out.spd = 0; out.dex = 0; out.stamina = 0;
    for (const [type, t] of Object.entries(byType)) {
      const f = armorFeats(c, type, t);
      out.spd += f.spd; out.dex += f.dex; out.stamina += f.stamina;
    }
    for (const k of ['spd', 'dex', 'stamina']) out[k] = Math.round(out[k] * 10) / 10;
    out.regen = Math.round(regen);
    out.standUp = Math.round(standUp);
    return out;
  }

  // A broken weapon is no weapon: it can't strike or parry, and the hand is free.
  function wieldedWeapon(c) {
    if (c.wield == null) return null;
    if (c.status && Array.isArray(c.status.dropped) && c.status.dropped.includes(c.wield)) return null;
    const w = c.weapons.find((x) => x.id === c.wield) || null;
    return w && Items.weaponBroken(w) ? null : w;
  }

  // The parrying dagger in the off hand: needs the hand free (no shield on the arm, no two-handed
  // weapon) and a weapon made for it.
  function offhandWeapon(c) {
    if (c.offhand == null || c.offhand === c.wield) return null;
    if (c.status && Array.isArray(c.status.dropped) && c.status.dropped.includes(c.offhand)) return null;
    const w = c.weapons.find((x) => x.id === c.offhand);
    if (!w || !WEAPONS[w.type].offhand || Items.weaponBroken(w)) return null;
    if (c.shield && c.shield.durability > 0) return null;
    const main = wieldedWeapon(c);
    if (main && WEAPONS[main.type].hands === 2) return null;
    return w;
  }

  // A shield can block only when it isn't broken and no two-handed weapon is held.
  function shieldReady(c) {
    if (!c.shield || c.shield.durability <= 0) return false;
    const w = wieldedWeapon(c);
    if (w && WEAPONS[w.type].hands === 2) return false;
    return true;
  }

  function shieldInfo(c) {
    if (!c.shield) return null;
    const s = Items.shieldStats(c.shield);
    return Object.assign({}, s, { durability: c.shield.durability, ready: shieldReady(c) });
  }

  // Combat-effective SPD/DEX after armor penalties.
  function combatAttr(c, a) {
    const ai = armorInfo(c);
    let v = attr(c, a);
    if (a === 'SPD') v -= ai.spd;
    if (a === 'DEX') v -= ai.dex;
    return Math.max(0, v);
  }

  // ---- Stamina ----------------------------------------------------------
  function maxStamina(c) {
    if (tireless(c)) return freshStamina(c); // nominal: tireless creatures never spend or lose it
    return Math.max(1, freshStamina(c) - (c.weary || 0));
  }

  // Current stamina never above the maximum (which reads current attributes, conditions included).
  function clampStamina(c) {
    if (tireless(c) || c.stamina == null) return;
    const m = maxStamina(c);
    if (c.stamina > m) c.stamina = m;
  }

  // Max stamina before weariness (CONFIG.weariness).
  function freshStamina(c) {
    let s = CONFIG.stamina.base + attr(c, 'STR') + attr(c, 'SPD') + attr(c, 'DEX');
    s += G.Effects.sum(c, 'stamina');
    if (tireless(c)) return Math.max(1, s);
    // A big creature (a boss: staminaMult) has more to give.
    return Math.round(s * G.Effects.mult(c, 'staminaMult'));
  }

  // A beat of combat wears a fighter down by the effort it took: each point of stamina spent or lost in it takes
  // CONFIG.weariness.perStamina off the maximum until a long rest (fractions carry, as wearyTime's do).
  function wearyBeat(c, spent) {
    const W = CONFIG.weariness;
    if (!W || tireless(c)) return 0;
    const cap = Math.floor(freshStamina(c) * W.cap);
    const before = c.weary || 0;
    const due = (c.wearyCarry || 0) + (W.perBeat || 0) + (W.perStamina || 0) * (spent || 0);
    const whole = Math.floor(due);
    c.wearyCarry = due - whole;
    c.weary = Math.min(cap, before + whole);
    c.stamina = Math.min(c.stamina, maxStamina(c));
    return c.weary - before;
  }

  // Time awake wears a character down too (CONFIG.weariness.perHour, plus `extra` a hour: the cold's): the fraction
  // carries over between calls.
  function wearyTime(c, minutes, extra) {
    const W = CONFIG.weariness;
    if (!W || !W.perHour || tireless(c) || !(minutes > 0)) return 0;
    const cap = Math.floor(freshStamina(c) * W.cap);
    const before = c.weary || 0;
    const due = (c.wearyCarry || 0) + freshStamina(c) * (W.perHour + (extra || 0)) * minutes / 60;
    const whole = Math.floor(due);
    c.wearyCarry = due - whole;
    c.weary = Math.min(cap, before + whole);
    c.stamina = Math.min(c.stamina, maxStamina(c));
    return c.weary - before;
  }

  // Cold (rules.yaml game.cold; World 5.2): what of `cold` gets through, after worn warmth (`warm` effects) and the
  // torso armor's (`armor`: padding warms, metal chills). Never below 0.
  function coldLeft(c, cold) {
    const K = (CONFIG.game || {}).cold;
    if (!K || !(cold > 0) || tireless(c)) return 0;
    const torso = armorAt(c, 'torso');
    return Math.max(0, cold - G.Effects.sum(c, 'warm') - ((torso && (K.armor || {})[torso.type]) || 0));
  }
  // Extra weariness a hour from it: a share of fresh stamina, as CONFIG.weariness.perHour.
  const coldWear = (c, cold) => coldLeft(c, cold) * (((CONFIG.game || {}).cold || {}).perHour || 0);

  // A beat's regeneration (CONFIG.stamina.regen): ⌊(CON + WIL) × per⌋ less the armor's penalty, plus gear,
  // conditions and hero mode.
  function regen(c) {
    if (tireless(c)) return 0;
    return Math.floor((attr(c, 'CON') + attr(c, 'WIL')) * CONFIG.stamina.regen.per) - armorInfo(c).regen + G.Effects.sum(c, 'regen') + (c.hero && CONFIG.hero ? CONFIG.hero.regen || 0 : 0);
  }

  // Tireless (undead, constructs): no stamina at all. Actions cost no stamina, and only time limits them.
  function tireless(c) {
    return G.Effects.has(c, 'tireless');
  }

  // ---- The clock (CONFIG.clock; OVERHAUL.md (git history) step F) ---------------------------------------------------------
  // What an action costs in ticks: its base (data.js) × the weapon's speed and strain × the SPD factor × gear's
  // costMult ÷ the body's tempo; less a Quick feat's ticks and a weapon's ticksLess; plus armor, gear and conditions'
  // ticks, webs and an arm wound; then fatigue's share of the whole. Rounded once, at the end; never under min.
  // opts: { speed, quick (a feat id), weapon (its ticksLess), arms (an arm wound counts), free (may cost 0) }.
  function spdFactor(c) {
    const K = CONFIG.clock.spd;
    return (K.base + 5 * K.per) / (K.base + attr(c, 'SPD') * K.per);
  }
  function armorTicks(c) {
    return (CONFIG.clock.armor || 0) * armorInfo(c).spd;
  }
  function quickTicks(c, feat) {
    return feat ? ((CONFIG.clock.quick || {})[feat] || 0) * rank(c, feat) : 0;
  }
  function tempo(c) {
    return G.Effects.mult(c, 'tempo');
  }
  // An arm wound's ticks on weapon blows, parries and blocks (wounds.places.arms.ticks).
  function armsTicks(c) {
    return woundEffect(c, 'arms', 'ticks');
  }
  // Webs (monster ability): each layer adds ticks and stamina to every action.
  function webTax(c) {
    const n = (c.status && c.status.webbed) || 0;
    if (!n) return { ticks: 0, stamina: 0 };
    const W = CONFIG.web;
    return { ticks: n * W.ticks, stamina: tireless(c) ? 0 : n * W.stamina };
  }
  // Fatigue (CONFIG.fatigueSteps): the share of an action's ticks added below half stamina, more below a quarter.
  function fatigueShare(c) {
    if (tireless(c)) return 0;
    const max = maxStamina(c);
    if (max <= 0) return 0;
    const frac = c.stamina / max;
    let p = 0;
    for (const step of CONFIG.fatigueSteps) if (frac < step.below) p = Math.max(p, step.share);
    return p;
  }
  function ticksFor(c, base, opts) {
    opts = opts || {};
    let v = base * (opts.speed || 1) * spdFactor(c) * G.Effects.mult(c, 'costMult') / Math.max(0.1, tempo(c));
    v -= quickTicks(c, opts.quick) + weaponTicksLess(opts.weapon);
    v += armorTicks(c) + G.Effects.sum(c, 'ticks') + webTax(c).ticks + (opts.arms ? armsTicks(c) : 0);
    v *= 1 + fatigueShare(c);
    return Math.max(opts.free ? 0 : CONFIG.clock.min, Math.round(v + 1e-9));
  }
  // The lead of an action of `ticks` with lead share `share` (data.js), at least 0 and at most the whole.
  function leadOf(ticks, share) {
    return Math.max(0, Math.min(ticks, Math.round(ticks * (share || 0))));
  }
  // Ticks a body takes to move d squares: a stretch's ticks for each `pace` squares, the armor's once.
  function moveTicks(c, d) {
    let v = (d * CONFIG.clock.stretch) / pace(c) * G.Effects.mult(c, 'costMult') / Math.max(0.1, tempo(c)) + armorTicks(c) + webTax(c).ticks;
    v *= 1 + fatigueShare(c);
    return Math.max(CONFIG.clock.min, Math.round(v + 1e-9));
  }
  // The most squares `ticks` carries this body in one move.
  function squaresIn(c, ticks) {
    let n = 0;
    while (n < 60 && moveTicks(c, n + 1) <= ticks) n++;
    return n;
  }
  // Squares in a stretch: round(moveBase + SPD / moveSpdDivisor) (+ Fleet Foot, − a tower shield, × moveMult, − a leg
  // wound, + boots' `move`), never under 1. Armor's SPD penalty counts here (combatAttr): it slows the feet.
  function pace(c) {
    let s = CONFIG.moveBase + combatAttr(c, 'SPD') / CONFIG.moveSpdDivisor + rank(c, 'fleet_foot');
    if (c.shield && c.shield.size === 'tower' && c.shield.durability > 0) s -= CONFIG.towerMovePenalty;
    const per = Math.max(1, s) * G.Effects.mult(c, 'moveMult');
    return Math.max(1, Math.round(per * 4) / 4 - woundEffect(c, 'legs', 'move')) + G.Effects.sum(c, 'move');
  }

  function strOffset(c) {
    return Math.max(0, Math.floor((attr(c, 'STR') - CONFIG.strOffsetPivot) / CONFIG.strOffsetDivisor));
  }

  // Stamina per action = base × weight factor + armor stamina penalty,
  // with STR offsetting the weight and armor parts, then feat reductions.
  function staminaCost(c, base, weight, reduction) {
    if (tireless(c)) return 0;
    const factor = weight ? CONFIG.weightFactor[weight] : 1;
    let penalty = base * (factor - 1) + armorInfo(c).stamina;
    penalty = Math.max(0, penalty - strOffset(c));
    return Math.max(0, Math.round(base + penalty - (reduction || 0)));
  }

  function effectiveWeight(c, weapon) {
    const w = Items.weaponStats(weapon).weight;
    const order = CONFIG.weightOrder;
    const i = Math.max(order.indexOf('light'), order.indexOf(w) - rank(c, 'heavy_weapon_training'));
    return order.indexOf(w) <= order.indexOf('light') ? w : order[i];
  }

  function isLightWeapon(weapon) {
    const w = Items.weaponStats(weapon).weight;
    return w === 'very light' || w === 'light';
  }

  // ---- Damage ------------------------------------------------------------
  function mainIndex(v) {
    let best = 0;
    for (let i = 1; i < 3; i++) if (v[i] > v[best]) best = i;
    return best;
  }

  function strBonus(c) {
    return Math.floor((attr(c, 'STR') - CONFIG.strBonusPivot) / CONFIG.strBonusDivisor);
  }

  // A blow's mode (CONFIG.blowModes): quick, normal or power; null for a shot, a fist or a spell.
  function modeOf(o) { return (o && CONFIG.blowModes && CONFIG.blowModes[o.mode]) || null; }

  function weaponDamage(c, weapon, face, motion, mode) {
    const def = Items.weaponStats(weapon);
    const raw = def.faces[face];
    let mult = CONFIG.motionMultiplier[motion] || 1;
    // Table model only: the physical model already counts mass.
    if (def.model === 'table' && def.weight === 'heavy') mult += CONFIG.heavyMultiplierAdjust[motion] || 0;
    // The blow's mode (CONFIG.blowModes) scales the weapon's own force by type, as the motion does: effort helps blunt
    // most, a point least; haste costs blunt most. STR's bonus is added after, unscaled.
    const M = mode && CONFIG.blowModes && CONFIG.blowModes[mode];
    const v = raw.map((x, i) => Math.round(x * mult * (M && M.damage && M.damage['PSB'[i]] != null ? M.damage['PSB'[i]] : 1)));
    const main = mainIndex(raw);
    // STR counts for as much as the blow needs it: little behind a sharp point, a lot behind a
    // mace (physical model; the table model adds it in full).
    const str = Math.trunc(strBonus(c) * (def.strMult[motion] != null ? def.strMult[motion] : 1));
    let bonus = motion === 'shoot' && !CONFIG.archery.strBonus ? 0 : str;
    if (isLightWeapon(weapon) && motion !== 'shoot') bonus += rank(c, 'precision');
    if (motion === 'twoHanded' || mode === 'power') bonus += rank(c, 'weight_of_the_blow');
    // An arm wound (wounds.places.arms.damage) weakens the blow.
    v[main] = Math.max(0, v[main] + bonus - woundEffect(c, 'arms', 'damage'));
    // A worn weapon (CONFIG.weaponWear) hits softer: a dull edge, a bent point, a loose head.
    const eff = weapon.natural ? 1 : Items.weaponEfficacy(weapon);
    return eff < 1 ? v.map((x) => Math.round(x * eff)) : v;
  }

  // The modes a thrust or swing is struck in (CONFIG.blowModes); a shot has none.
  const MODES = ['normal', 'quick', 'power']; // the plain blow first
  function modesFor(motion) { return motion === 'shoot' || !CONFIG.blowModes ? [null] : MODES; }
  // A weapon's blows (weapons.yaml motions). A hand-and-a-half weapon has both swings; the pane's Swing button takes
  // the two-handed one when it can (src/ui/views/battle.js commandModel).
  function blowMotions(c, motions) {
    return (motions || []).filter((m) => MOTIONS[m]);
  }

  // ---- Action catalog for one character --------------------------------
  // Returns every attack the character could declare right now.
  function attackOptions(c) {
    const opts = [];
    const st = c.status || freshStatus();
    // Holding or held: only grapple-usable weapons (a dagger) and no two-handed blows. In a clinch
    // long weapons are merely cramped (range 1), but there's no room to swing two-handed or shoot.
    // Pinned: nothing but trying to break free.
    const grappling = !!holding(c) || isHeld(c);
    const tangled = !!grapple(c);
    if (isPinned(c)) return opts;
    const w = wieldedWeapon(c);
    if (w) {
      const def = Items.weaponStats(w);
      const usable = !grappling || def.grappleUsable;
      if (usable) {
        for (const motion of blowMotions(c, def.motions)) {
          const m = MOTIONS[motion];
          if (m.requiresFeat && !rank(c, m.requiresFeat)) continue;
          if (motion === 'shoot' && (tangled || st.prone)) continue;
          // Lean: no two-handed attacks while carrying a shield.
          const twoHands = m.twoHands || def.hands === 2;
          if (twoHands && c.shield && c.shield.durability > 0 && def.hands !== 2) continue;
          if (twoHands && tangled) continue;
          for (const face of m.faces) {
            if (!def.faces[face]) continue;
            if (face === 'hilt' && !(def.sword && rank(c, 'murder_stroke'))) continue;
            if (motion === 'shoot') {
              // One option per arrowhead carried (broadheads if none at all).
              const heads = Object.values(CONFIG.archery.heads);
              const carried = heads.filter((hd) => (c.inventory && c.inventory[hd.ammo]) > 0);
              for (const hd of carried.length ? carried : heads.slice(0, 1)) opts.push(arrowOption(c, strikeOption(c, w, face, motion), hd));
            } else for (const mode of modesFor(motion)) opts.push(strikeOption(c, w, face, motion, 0, mode));
          }
        }
        if (def.sword && rank(c, 'half_swording') && !grappling) {
          // Gripping the blade shortens the sword: a close-range technique with no penalty.
          const o = strikeOption(c, w, 'point', 'thrust', 2.5); // the grip shifted: dearer
          o.halfSword = true;
          o.label = 'Half-sword thrust';
          o.minRange = 1;
          o.maxRange = o.reach = 1;
          o.closePenalty = false;
          o.clinchPenalty = false;
          if (o.punch) o.punch = Math.round(o.punch * CONFIG.weaponPhysics.grip * 100) / 100; // both hands on the blade
          opts.push(o);
        }
      }
    }
    // The off-hand parrying dagger stabs too.
    const off = offhandWeapon(c);
    if (off && !st.prone) {
      const o = strikeOption(c, off, 'point', 'thrust');
      o.offhand = true;
      o.label = 'Off-hand thrust';
      opts.push(o);
    }
    // Natural weapons (monsters): always ready; a held monster keeps only its grapple-usable ones.
    for (const type of c.natural || []) {
      const def = WEAPONS[type] && Items.weaponStats(type);
      if (!def || (grappling && !def.grappleUsable)) continue;
      const pseudo = { id: 'nat-' + type, type, craft: 'average', natural: true };
      for (const motion of (def.motions || []).filter((x) => MOTIONS[x])) {
        const m = MOTIONS[motion];
        if (m.requiresFeat && !rank(c, m.requiresFeat)) continue;
        if (tangled && m.twoHands) continue;
        for (const face of m.faces) if (def.faces[face]) for (const mode of modesFor(motion)) opts.push(strikeOption(c, pseudo, face, motion, 0, mode));
      }
    }
    if (!c.noUnarmed) {
      // Unarmed: a punch needs a free hand.
      if (handsBusy(c) < 2) opts.push(unarmedOption(c, 'punch'));
      if (!grappling && !st.prone) opts.push(unarmedOption(c, 'kick'));
      if (shieldReady(c) && rank(c, 'shield_bash') && !grappling) opts.push(unarmedOption(c, 'shieldBash'));
    }
    // Spells need a free hand (see magic.js); a power doesn't. Bolts are attacks; the other spells are cast actions
    // (Combat.legalActions). Steady Mind: a bolt even in a grapple, a hand free. (A monster with no unarmed blow, an
    // efreet lord or a ghost, still has its bolts.)
    if (G.Magic && (!grappling || rank(c, 'steady_mind'))) for (const o of G.Magic.spellOptions(c)) if (o.kind === 'strike' && (o.power || castingHands(c))) opts.push(o);
    // Flurry: a light weapon's thrust doubled into one action, at half again the ticks and twice the stamina.
    if (rank(c, 'flurry')) {
      for (const o of opts.slice()) {
        const w = o.weaponId && !o.offhand && c.weapons.find((x) => x.id === o.weaponId);
        if (w && o.motion === 'thrust' && !o.halfSword && o.mode === 'normal' && isLightWeapon(w)) opts.push(Object.assign({}, o, { flurry: true, label: 'Flurry', ticks: Math.round(o.ticks * 1.5), stamina: o.stamina * 2 }));
      }
    }
    // Whirlwind (Reaper capstone, CONFIG.whirlwind): a two-handed weapon's swung edge or head, struck at every foe it reaches.
    if (rank(c, 'whirlwind') && CONFIG.whirlwind) {
      const K = CONFIG.whirlwind;
      for (const o of opts.slice()) {
        const w = o.weaponId && !o.offhand && c.weapons.find((x) => x.id === o.weaponId);
        if (w && WEAPONS[w.type].hands === 2 && o.mode === 'normal' && ['swing', 'twoHanded'].includes(o.motion) && (o.face === 'edge' || o.face === 'head') && !o.unarmed && !o.natural && !o.spell && !o.ranged) {
          opts.push(Object.assign({}, o, { whirlwind: true, sweep: true, label: 'Whirlwind', ticks: Math.round(o.ticks * K.ticks), lead: Math.round(o.lead * K.ticks), stamina: Math.ceil(o.stamina * K.stamina) }));
        }
      }
    }
    // Webs: their ticks are in every cost already (ticksFor); their stamina is added here.
    const t = webTax(c);
    if (t.stamina) for (const o of opts) o.stamina += t.stamina;
    // A blow is named by its motion alone ("Thrust"); the striking part is added only where one weapon has two blows
    // of that name (a halberd's swing with the edge and with the head).
    for (const o of opts) {
      if (!o.face || o.natural || o.arrowHead || !/^\S+( \S+)*$/.test(o.label)) continue;
      if (opts.some((x) => x !== o && x.weaponId === o.weaponId && x.label === o.label && x.face !== o.face)) o.sameName = true;
    }
    for (const o of opts) if (o.sameName) { o.label = `${o.label} (${o.face})`; delete o.sameName; }
    return opts.filter((o) => !o.tooHeavy);
  }

  // A free hand to cast with, or Battle Casting (cast with sword and shield in hand).
  // A free hand, Battle Casting, or a focus in hand (a staff: weapons.yaml `focus`).
  function castingHands(c) {
    const w = wieldedWeapon(c);
    return handsBusy(c) < 2 || rank(c, 'battle_casting') > 0 || !!(w && WEAPONS[w.type].focus && !(shieldReady(c) || offhandWeapon(c)));
  }

  function handsBusy(c) {
    const w = wieldedWeapon(c);
    return (w ? Math.ceil(WEAPONS[w.type].hands === 1.5 ? 1 : WEAPONS[w.type].hands) : 0) + (shieldReady(c) || offhandWeapon(c) ? 1 : 0);
  }

  // Is a target at grid distance d inside this attack's range band?
  function inRange(opt, d) {
    return d >= (opt.minRange || 1) && d <= (opt.maxRange != null ? opt.maxRange : opt.reach || 1);
  }

  // Names an attack option (to find it again: a declaration's option, the AI's "repeat").
  function optionKey(o) {
    return [o.weaponId || o.spellKey || o.unarmed || '', o.motion, o.face || '', o.label].join('|');
  }

  // A committed fighter can't block or parry while a Powerful blow, a drawn bow or a gathered (Strong) spell is in its
  // lead (CONFIG.clock.exposes).
  function exposesMotion(motion, drawn, mode) {
    const E = CONFIG.clock.exposes || {};
    return (E.motions || []).includes(motion) || (!!mode && (E.modes || []).includes(mode)) || (drawn && !!E.bows);
  }

  // How hard this weapon is for this wielder in this motion: load / capacity (1 = at the limit
  // of a functional swing). Natural weapons are the body itself: 0.
  function weaponStrain(c, w, motion) {
    const def = Items.weaponStats(w);
    const X = CONFIG.weaponPhysics;
    if (def.model !== 'physical' || def.natural || !def.load || !X.strain) return 0;
    const raw = G.DATA.WEAPONS[w.type] || {};
    const twoHands = raw.hands === 2 || motion === 'twoHanded';
    const cap = Math.max(0.1, attr(c, 'STR')) * X.strain.kgPerStr * (twoHands ? X.grip : 1) * (1 + X.strain.perTraining * rank(c, 'heavy_weapon_training'));
    return (motion === 'thrust' ? def.load.thrust : def.load.swing) / cap;
  }

  function strikeOption(c, w, face, motion, extra, mode) {
    const def = Items.weaponStats(w);
    const m = MOTIONS[motion];
    if (!mode && motion !== 'shoot' && CONFIG.blowModes) mode = 'normal';
    const M = (mode && CONFIG.blowModes && CONFIG.blowModes[mode]) || null;
    // A bow's shot is drawn (its lead: `draw.ticks`, exposed), then loosed.
    const draw = motion === 'shoot' && def.draw ? def.draw : null;
    let base = motion === 'shoot' && def.shootTicks ? def.shootTicks : m.ticks;
    const baseSt = motion === 'shoot' && def.shootStamina != null ? def.shootStamina : m.stamina;
    let speed = 1, strain = 0, strainF = 1;
    if (def.model === 'physical') {
      // Natural speed, then strain: the weapon's load against this wielder's strength.
      if (motion !== 'shoot') {
        strain = weaponStrain(c, w, motion);
        strainF = strain > 1 ? Math.pow(strain, CONFIG.weaponPhysics.strain.exp) : 1;
        speed = (motion === 'thrust' ? def.speed.thrust : def.speed.swing) * strainF;
      }
    } else if (def.weight === 'very light' && (motion === 'thrust' || motion === 'swing')) base -= CONFIG.clock.veryLight;
    base += extra || 0;
    if (M) base *= M.ticks;
    const quick = motion === 'thrust' ? 'quick_thrust' : motion === 'twoHanded' || mode === 'power' ? 'heavy_tempo' : draw ? 'quick_draw' : null;
    const ticks = ticksFor(c, base, { speed, quick, weapon: w.natural ? null : w, arms: true });
    const lead = leadOf(ticks, draw ? draw.ticks / base : M && M.lead != null ? M.lead : Math.min(0.9, m.lead + ((M && M.leadAdd) || 0)));
    let red = 0;
    if (isLightWeapon(w) && (motion === 'thrust' || motion === 'swing')) red += rank(c, 'light_touch');
    const stMult = !M ? 1 : mode === 'power' && M.featStamina != null && rank(c, 'power_swing') ? M.featStamina : M.stamina;
    const stamina = Math.round(strainF * Math.max(CONFIG.minStrikeStamina || 0, staminaCost(c, Math.max(0, baseSt * stMult), effectiveWeight(c, w), red)));
    // Range band: the motion's reach (weapons.yaml), cramped inside reach.min; in a clinch, cramped
    // unless the weapon is closeOK (computeHit).
    let minRange = Items.reachMin(def), maxRange = Items.reachOf(def, motion === 'thrust' ? 'thrust' : 'swing') || 1, closePenalty = false, ranged = false;
    if (motion === 'thrust' && rank(c, 'lunge')) maxRange += 1;
    let clinchPenalty = !def.closeOK && !def.natural;
    if (motion === 'shoot') {
      minRange = rank(c, 'point_blank') ? 1 : def.ranged.min;
      maxRange = def.ranged.max;
      closePenalty = false;
      clinchPenalty = false;
      ranged = true;
    }
    if (face === 'hilt') { closePenalty = false; clinchPenalty = false; minRange = 1; } // the murder stroke is a close technique
    if (minRange > 1 && !ranged && CONFIG.range.closeRule !== 'cannot') {
      // Inside the weapon's reach (a spear's point at 1): it can still be jabbed with the shaft or
      // swung from the haft, penalized ('blunt' or 'half'); under 'cannot' it can't be used there.
      minRange = 1;
      closePenalty = true;
    }
    const trait = def.trait || {};
    if (def.natural && motion === 'shoot') { minRange = def.ranged.min; maxRange = def.ranged.max; ranged = true; closePenalty = false; }
    // Punch (CONFIG.pierce): what drives the point into armor. Heavier motions drive harder, and STR
    // puts the body behind a hand-driven point (not behind an arrow).
    let punch = (def.punch && def.punch[face]) || 0;
    if (punch && motion !== 'shoot') {
      punch *= (CONFIG.motionMultiplier[motion] || 1) * ((M && M.damage && M.damage.P) || 1) * Math.max(0.5, 1 + ((CONFIG.pierce && CONFIG.pierce.strPer) || 0) * strBonus(c));
      if (face === 'point' && def.punch.pointMax != null) punch = Math.min(punch, def.punch.pointMax);
      punch = Math.round(punch * Items.weaponEfficacy(w) * 100) / 100;
    }
    return {
      kind: 'strike', weaponId: w.id, weaponType: w.type, face, motion, mode: mode || null, ticks, lead, exposes: exposesMotion(motion, !!draw, mode), stamina, punch, clinchPenalty,
      natural: !!def.natural, knockdown: trait.knockdown || null, venom: trait.venom || null, sap: trait.sap || null, rust: trait.rust || null, shieldCrush: !!trait.shieldCrush, web: trait.web || null,
      reach: maxRange, minRange, maxRange, closePenalty, ranged, longRange: ranged ? def.ranged.long : null,
      strain: Math.round(strain * 100) / 100, tooHeavy: strain > CONFIG.weaponPhysics.strain.max,
      damage: weaponDamage(c, w, face, motion, mode), wound: def.wound[face] || null,
      label: blowLabel(M, def.natural ? def.name : m.name),
    };
  }

  // "Quick thrust", "Swing", "Powerful bite".
  function blowLabel(M, name) {
    return M && M.name ? `${M.name} ${name.charAt(0).toLowerCase()}${name.slice(1)}` : name;
  }

  // A shot with a particular arrowhead.
  function arrowOption(c, o, hd) {
    o.arrowHead = hd.name;
    o.ammo = hd.ammo;
    if (o.punch && hd.punch != null) o.punch = Math.round(o.punch * hd.punch * 100) / 100;
    o.damage = o.damage.slice();
    const i = mainIndex(o.damage);
    o.damage[i] = Math.max(0, o.damage[i] + hd.damage);
    o.label = `Shoot (${hd.name})`;
    return o;
  }

  // Arrows left for this option (broadheads are 'arrows', bodkins 'bodkins').
  function ammoLeft(c, o) {
    return (c.inventory && c.inventory[o.ammo || 'arrows']) || 0;
  }

  // What a fighter should know about their gear: weapons worn down or broken, arrows running out (CONFIG.gearWarn).
  // arrows: the count to judge by (the party's shared supply outside a fight); else what they carry.
  // Returns [{ kind: 'worn' | 'broken' | 'arrows', text }].
  function gearWarnings(c, arrows) {
    const W = CONFIG.gearWarn || {};
    const out = [];
    const seen = new Set();
    for (const id of [c.wield, c.offhand, c.sidearm]) {
      const w = id && c.weapons.find((x) => x.id === id);
      if (!w || seen.has(w.id)) continue;
      seen.add(w.id);
      const max = Items.weaponMaxDurability(w);
      if (!max) continue;
      const d = Items.weaponDurability(w);
      const name = Items.itemName(w);
      if (d <= 0) out.push({ kind: 'broken', text: `${name} is broken` });
      else if (d / max <= (W.weaponWorn != null ? W.weaponWorn : 0.5)) out.push({ kind: 'worn', text: `${name} is worn (${d}/${max}): it hits for less and will break` });
    }
    if (c.weapons.some((w) => WEAPONS[w.type] && WEAPONS[w.type].ranged)) {
      const n = arrows != null ? arrows : ((c.inventory && c.inventory.arrows) || 0) + ((c.inventory && c.inventory.bodkins) || 0);
      if (n <= (W.arrowsLow != null ? W.arrowsLow : 5)) out.push({ kind: 'arrows', text: n ? `${n} arrow${n === 1 ? '' : 's'} left` : 'No arrows left' });
    }
    return out;
  }

  function unarmedOption(c, kind) {
    const a = ACTIONS[kind];
    let red = 0;
    if (kind === 'punch' || kind === 'kick') red += rank(c, 'brawlers_wind');
    const ticks = ticksFor(c, a.ticks, { quick: kind === 'punch' || kind === 'kick' ? 'quick_hands' : null, arms: kind !== 'kick' });
    const lead = leadOf(ticks, a.lead);
    const dmg = a.damage.slice();
    if (kind === 'punch' || kind === 'kick') dmg[2] += rank(c, 'heavy_hands');
    dmg[2] = Math.max(0, dmg[2] + strBonus(c));
    return {
      kind: 'strike', unarmed: kind, motion: kind === 'shieldBash' ? 'swing' : 'unarmed', ticks, lead,
      stamina: staminaCost(c, a.stamina, null, red), reach: 1, minRange: 1, maxRange: CONFIG.range.maneuverMax,
      closePenalty: false, damage: dmg, label: a.name,
      // A fist or a boot winds and bruises; it breaks nothing without the feat (CONFIG.unarmed).
      staminaOnly: (kind === 'punch' || kind === 'kick') && !!(CONFIG.unarmed && CONFIG.unarmed.attrFeat) && !rank(c, CONFIG.unarmed.attrFeat) && !(sizeOf(c) > (CONFIG.unarmed.minSize == null ? Infinity : CONFIG.unarmed.minSize)),
    };
  }

  // Ticks, lead and stamina for an action other than a blow. extra: { ticks } for a move or a wait.
  function actionCost(c, kind, extra) {
    const st = c.status || freshStatus();
    const a = ACTIONS[kind];
    const M = CONFIG.maneuver;
    let base = a.ticks || 0, red = 0, quick = null, stBase = a.stamina, arms = false, weapon = null, share = a.lead || 0;
    const web = webTax(c).stamina;
    switch (kind) {
      case 'block': {
        const s = shieldInfo(c);
        base = s ? s.blockTicks : 5;
        quick = 'quick_block';
        red = rank(c, 'economical_block');
        arms = true;
        break;
      }
      case 'parry':
      case 'offParry':
        quick = 'quick_parry';
        red = rank(c, 'economical_parry');
        arms = true;
        weapon = kind === 'parry' ? wieldedWeapon(c) : offhandWeapon(c);
        break;
      case 'dodge':
        quick = 'quick_dodge';
        red = rank(c, 'light_on_your_feet');
        if (CONFIG.defense.dodgeStamina != null) stBase = CONFIG.defense.dodgeStamina;
        break;
      case 'standUp': {
        const K = CONFIG.standUp;
        const type = armorInfo(c).type;
        const k = K.ticks[type] != null ? type : 'none';
        base = rank(c, 'kip_up') ? 3 : K.ticks[k];
        const ticks = ticksFor(c, base);
        return { ticks, lead: leadOf(ticks, share), stamina: staminaCost(c, K.stamina[k], null, 0) + web };
      }
      case 'clinch':
      case 'grapple':
      case 'pin':
      case 'throw':
      case 'break': {
        if (kind !== 'break') red = rank(c, 'brawlers_wind');
        const ticks = ticksFor(c, base);
        return { ticks, lead: leadOf(ticks, share), stamina: staminaCost(c, CONFIG.grappling.stamina[kind], null, red) + web };
      }
      case 'bandage':
        if (rank(c, 'field_dressing')) base = 2.5;
        break;
      case 'move':
        return { ticks: (extra && extra.ticks) || moveTicks(c, 1), lead: 0, stamina: staminaCost(c, stBase, null, rank(c, 'light_on_your_feet')) + web };
      case 'wait':
      case 'ready':
        return { ticks: Math.max(0, Math.round((extra && extra.ticks) || 0)), lead: 0, stamina: 0 };
      case 'dropWeapon':
        return { ticks: 0, lead: 0, stamina: 0 };
    }
    if (kind === 'block' || kind === 'parry' || kind === 'dodge') {
      if (st.prone) base += M.proneDefenseTicks;
      if (isHeld(c)) base += M.grappledDefenseTicks;
    }
    const ticks = ticksFor(c, base, { quick, weapon, arms });
    return { ticks, lead: leadOf(ticks, share), stamina: staminaCost(c, stBase, null, red) + web };
  }

  // ---- Wounds and life (CONFIG.wounds; OVERHAUL.md (git history) step E) -------------------------------------------------
  // A wound is { place, sev 1–3, kind, bleed, pts }: pts the points past the armor it stands for. A body holds
  // wounds.boxes × size of severity; filling them, a head wound at its `down` severity, or a severity-3 wound that
  // shock doesn't resist takes it down: out of the fight, keeping its armor. Struck again while down, it dies; left
  // bleeding when the fight ends with no one of its side to bind it, it may (Combat.settleFallen). CON resists shock
  // and bleeding; WIL acts through the penalties (pain).
  const WK = () => CONFIG.wounds;
  function sizeOf(c) {
    return (c && c.traits && c.traits.size) || 1;
  }
  function wounds(c) {
    return c.wounds || (c.wounds = []);
  }
  // Wound boxes: the severity this body holds before it goes down.
  function boxes(c) {
    return Math.max(1, Math.round(WK().boxes * sizeOf(c)));
  }
  // A wound counts as at most 3 in the boxes: a mortal or destroyed wound is the outcome itself (wounds.mortal).
  function woundLoad(c) {
    return wounds(c).reduce((t, w) => t + Math.min(3, w.sev), 0);
  }
  // The severity that is mortal, and the one that is destroyed (wounds.mortal, wounds.destroy; Infinity: none).
  function mortalSev() {
    return (WK().mortal && WK().mortal.sev) || Infinity;
  }
  function destroySev() {
    return (WK().destroy && WK().destroy.sev) || Infinity;
  }
  // The worst severity a striker of this size can deal (wounds.destroy.size: only a bigger body destroys).
  function maxSevFrom(attacker) {
    const T = WK().severity.length, D = WK().destroy;
    if (!D || !(D.sev <= T)) return T;
    return attacker && sizeOf(attacker) > (D.size || 1) ? T : Math.min(T, D.sev - 1);
  }
  // Dying (wounds.mortal; combat-enhancement.md (git history) §10): down with a mortal wound, the clock running.
  function isDying(c) {
    return !!(c && isDown(c) && !tireless(c) && wounds(c).some((w) => w.sev >= mortalSev()));
  }
  // Beats a dying body has, from CON.
  function dyingBeats(c) {
    const M = WK().mortal || {};
    return (M.beats || 0) + Math.floor(attr(c, 'CON') / (M.conPer || 99));
  }
  // The severity `pts` points past the armor make in this body (0: a scratch).
  function severityOf(c, pts) {
    const T = WK().severity, z = sizeOf(c);
    let s = 0;
    for (let i = 0; i < T.length; i++) if (pts >= T[i] * z) s = i + 1;
    return s;
  }
  // Bleeding, all wounds together; a round's blood loss is this × wounds.bleed.harm, less CON's share (points of harm
  // on one wound of blood loss at the torso: Combat.beatBody).
  function bleeding(c) {
    return wounds(c).reduce((t, w) => t + (w.bleed || 0), 0);
  }
  function bleedLoss(c) {
    const B = WK().bleed, n = bleeding(c);
    return n > 0 ? Math.max(0, n * B.harm - Math.floor(attr(c, 'CON') / B.conPer)) : 0;
  }
  // Pain (wounds.pain): the severity points a fighter acts through, from WIL.
  function grit(c) {
    return Math.floor(attr(c, 'WIL') / WK().pain);
  }
  // The severity a place's penalties read: its wounds' severities summed (at most 3), less grit.
  function painAt(c, place) {
    const s = Math.min(3, wounds(c).filter((w) => w.place === place).reduce((t, w) => t + w.sev, 0));
    return Math.max(0, s - grit(c));
  }
  // A place's penalty (wounds.places[place][key], by the severity it reads; raw: before pain).
  function woundEffect(c, place, key, raw) {
    const t = (WK().places[place] || {})[key];
    if (!Array.isArray(t) || !c || !c.wounds || !c.wounds.length) return 0;
    const s = raw ? Math.min(3, wounds(c).filter((w) => w.place === place).reduce((n, w) => n + w.sev, 0)) : painAt(c, place);
    return s > 0 ? t[Math.min(t.length, s) - 1] || 0 : 0;
  }
  // The worst severity of one wound at a place (for the drops, falls and down that pain doesn't touch).
  function worstAt(c, place) {
    return wounds(c).reduce((m, w) => (w.place === place && w.sev > m ? w.sev : m), 0);
  }
  // A leg wound at its `fell` severity: down, and can't stand while it lasts.
  function cannotStand(c) {
    const f = (WK().places.legs || {}).fell;
    return f != null && worstAt(c, 'legs') >= f;
  }

  // Down: out of the fight from wounds (not a collapse, which the body comes round from).
  function isDown(c) {
    return !!(c && c.status.down && !c.status.dead);
  }
  function goDown(c) {
    const st = c.status;
    if (tireless(c)) { st.dead = true; st.unconscious = true; st.down = false; return; } // a frame broken past use
    st.down = true;
    st.unconscious = true;
    st.collapsed = null;
    st.prone = true;
  }

  // A wound lands: w { place, sev, kind, bleed, pts, vital }. shock: a d10 for a severity-3 wound's shock check (null:
  // no check, as for harm over time; the wound then downs only by the boxes). A wound on a body already down kills
  // it (hero mode: no more than down), unless sameBlow (a cut carried on from a wound of the same blow that downed
  // it). Returns { wound, down, dead, shock: {roll, need, held} | null }.
  function addWound(c, w, shock, sameBlow) {
    const out = { wound: null, down: false, dead: false, shock: null };
    if (!(w.sev > 0) || c.status.dead) return out;
    const wasDown = isDown(c);
    const wd = { place: w.place || 'torso', sev: Math.min(WK().severity.length, w.sev), kind: w.kind || 'harm', bleed: tireless(c) ? 0 : Math.max(0, w.bleed || 0), pts: w.pts || 0 };
    if (w.vital) wd.vital = true;
    const P = WK().places[wd.place] || {};
    // A destroyed limb is gone (wounds.destroy); the body goes down dying.
    if (wd.sev >= destroySev() && P.dead == null) wd.lost = true;
    wounds(c).push(wd);
    out.wound = wd;
    // A wound at the place's `dead` severity kills outright (a mortal head wound, a destroyed torso).
    if (P.dead != null && wd.sev >= P.dead && !c.hero) {
      c.status.dead = true; c.status.unconscious = true; c.status.down = false; c.status.prone = true; out.dead = true;
      return out;
    }
    if (wasDown) {
      if (!c.hero && !sameBlow) { c.status.dead = true; c.status.unconscious = true; out.dead = true; }
      return out;
    }
    let down = woundLoad(c) >= boxes(c) || (P.down != null && wd.sev >= P.down) || wd.sev >= mortalSev() || (P.dead != null && wd.sev >= P.dead);
    if (!down && wd.sev === 3 && shock != null && !tireless(c)) {
      const need = WK().shock;
      const held = shock + attr(c, 'CON') >= need;
      out.shock = { roll: shock, need, held };
      if (!held) down = true;
    }
    if (down) {
      goDown(c);
      out.down = !c.status.dead;
      out.dead = c.status.dead;
    }
    if (isDying(c)) { out.dying = true; if (c.status.dying == null) c.status.dying = dyingBeats(c); }
    return out;
  }

  // Harm with no blow behind it (a burn or poison over time, a wrenched joint, a squeeze, a fall, an old save's
  // attribute damage): `pts` more on the one wound of that kind at that place, its severity read again from all of
  // them. No shock check; the boxes still count. Returns addWound's result for a new or worse wound.
  function harm(c, pts, place, kind) {
    if (!(pts > 0) || c.status.dead) return { wound: null, down: false, dead: false, shock: null };
    place = place || 'torso';
    kind = kind || 'harm';
    const w = wounds(c).find((x) => x.place === place && x.kind === kind && x.ongoing);
    const total = (w ? w.pts : 0) + pts;
    const sev = Math.min(3, severityOf(c, total));
    if (w) {
      const more = sev - w.sev;
      w.pts = total;
      if (more <= 0) return { wound: w, down: false, dead: false, shock: null };
      w.sev = sev;
      const out = { wound: w, down: false, dead: false, shock: null };
      if (isDown(c)) { if (!c.hero) { c.status.dead = true; c.status.unconscious = true; out.dead = true; } return out; }
      if (woundLoad(c) >= boxes(c)) { goDown(c); out.down = !c.status.dead; out.dead = c.status.dead; }
      return out;
    }
    const out = addWound(c, { place, sev, kind, bleed: 0, pts: total }, null);
    if (out.wound) out.wound.ongoing = true;
    else wounds(c).push({ place, sev: 0, kind, bleed: 0, pts: total, ongoing: true });
    return out;
  }

  // Mend: the worst wound `steps` severity better (gone at 0), `n` times over; returns the severity mended. A down
  // body mended under its boxes, with no wound that drops it on its own, comes to (on the ground).
  function mendWounds(c, steps, n) {
    let mended = 0;
    for (let i = 0; i < (n || 1); i++) {
      const list = wounds(c).filter((w) => w.sev > 0).sort((a, b) => b.sev - a.sev || (b.bleed || 0) - (a.bleed || 0));
      const w = list[0];
      if (!w) break;
      const by = Math.min(steps, w.sev);
      w.sev -= by;
      mended += by;
      if (w.bleed) w.bleed = Math.min(w.bleed, w.sev);
      w.pts = w.sev > 0 ? WK().severity[w.sev - 1] * sizeOf(c) : 0;
      if (w.sev < destroySev()) delete w.lost;
    }
    c.wounds = wounds(c).filter((w) => w.sev > 0);
    if (isDown(c) && woundLoad(c) < boxes(c) && !downedByPlace(c)) comeRound(c);
    if (!isDying(c)) c.status.dying = null;
    return mended;
  }
  // A wound that keeps the body down whatever the boxes say (a head wound at its `down` severity, a mortal wound).
  function downedByPlace(c) {
    return wounds(c).some((w) => w.sev >= mortalSev()) || Object.entries(WK().places).some(([p, P]) => P.down != null && worstAt(c, p) >= P.down);
  }
  // Bind: every wound stops bleeding. Returns the bleeding stopped.
  function bindWounds(c) {
    const n = bleeding(c);
    for (const w of wounds(c)) w.bleed = 0;
    return n;
  }
  // A potion's `use` (items.yaml goods) on a body: what it would do, or why it does nothing. `apply` does it.
  const POISONS = ['venom', 'plague', 'poisoned', 'diseased'];
  function potionUse(c, use, apply) {
    const u = use || {};
    const conds = (c.status && c.status.conds) || [];
    if (u.heal) {
      if (!woundLoad(c)) return { ok: false, reason: `${c.name} is unhurt.` };
      if (!apply) return { ok: true };
      const n = mendWounds(c, 1, u.heal);
      return { ok: true, line: `${c.name}'s wounds mend ${n} step${n === 1 ? '' : 's'}` };
    }
    if (u.cure === 'bleeding') {
      if (!bleeding(c)) return { ok: false, reason: 'Not bleeding.' };
      if (apply) bindWounds(c);
      return { ok: true, line: `${c.name}'s bleeding stops` };
    }
    if (u.cure === 'poison') {
      if (!conds.some((x) => POISONS.includes(x.key))) return { ok: false, reason: 'Not poisoned.' };
      if (apply) c.status.conds = conds.filter((x) => !POISONS.includes(x.key));
      return { ok: true, line: `${c.name} is clean again` };
    }
    return { ok: false, reason: 'Nothing to drink it for.' };
  }
  function healAll(c) {
    c.wounds = [];
  }
  // A few words for each wound, worst first, as the sheet and the battle screen show them: "torso 2 (bleeding 2):
  // −4 stamina a beat".
  function woundWords(c, w) {
    const P = WK().places[w.place] || {};
    const at = (k) => (Array.isArray(P[k]) ? P[k][Math.min(P[k].length, w.sev) - 1] : 0);
    const bits = [];
    if (P.ticks && at('ticks')) bits.push(`+${at('ticks')} ticks to blows`);
    if (P.damage && at('damage')) bits.push(`−${at('damage')} damage`);
    if (P.move && at('move')) bits.push(`−${at('move')} squares`);
    if (P.dodge && at('dodge')) bits.push(`−${at('dodge')} dodge`);
    if (P.stamina && at('stamina')) bits.push(`−${at('stamina')} stamina a beat`);
    if (P.stun && w.sev <= P.stun.length) bits.push('stuns');
    if (P.drop != null && w.sev >= P.drop) bits.push('dropped what it held');
    if (P.fell != null && w.sev >= P.fell) bits.push("can't stand");
    if (P.down != null && w.sev >= P.down) bits.push('down');
    if (w.lost) bits.push('the limb is gone');
    if (w.sev >= mortalSev() && !(P.dead != null && w.sev >= P.dead)) bits.push('mortal');
    return bits.join(', ');
  }
  function describeWounds(c) {
    const names = (CONFIG.locations && CONFIG.locations.names) || {};
    return wounds(c).filter((w) => w.sev > 0).slice().sort((a, b) => b.sev - a.sev).map((w) => ({
      place: w.place, name: names[w.place] || w.place, sev: w.sev, kind: w.kind, bleed: w.bleed || 0,
      text: `${(names[w.place] || w.place).toLowerCase()} ${w.sev}${w.bleed ? `, bleeding ${w.bleed}` : ''}`,
      does: woundWords(c, w),
    }));
  }

  function updateCondition(c) {
    const st = c.status;
    if (tireless(c)) {
      // No stamina to run out of: a tireless creature fights until its body is broken.
      c.stamina = maxStamina(c);
      if (!st.dead && woundLoad(c) >= boxes(c)) goDown(c);
      return st;
    }
    if (st.dead) { st.unconscious = true; return st; }
    if (!st.down && woundLoad(c) >= boxes(c)) goDown(c);
    else if (c.stamina <= 0 && !st.unconscious) {
      // R3 (CONFIG.stamina.collapse): run dry and you collapse for a while, not for the fight. The fight stamps the
      // round (Combat) and brings them round when it is up.
      st.unconscious = true;
      st.collapsed = { round: null };
      st.prone = true;
    }
    return st;
  }

  // Down from running out of stamina (R3), as against down from wounds.
  function collapsed(c) {
    return !!(c && c.status.unconscious && !c.status.dead && c.status.collapsed);
  }

  // Back on their feet's worth of awake (rouse, healing, Rally, or the collapse running its course): `stamina` at least.
  function comeRound(c, stamina) {
    if (!c || c.status.dead) return false;
    const was = c.status.unconscious;
    if (stamina != null) c.stamina = Math.max(c.stamina, Math.min(maxStamina(c), stamina));
    if (c.stamina <= 0) c.stamina = 1;
    c.status.unconscious = false;
    c.status.collapsed = null;
    c.status.down = false;
    return was;
  }

  // One beat's regeneration (R1, CONFIG.stamina.regen): regen() in full when the fighter lost no stamina to a blow
  // this beat, `struck` of it (rounded up, at least 1) when they did. Negative regeneration (heavy armor) is whole
  // either way.
  function beatRegen(c, struck) {
    const full = regen(c);
    if (full <= 0 || !struck) return full;
    return Math.max(1, Math.ceil(full * CONFIG.stamina.regen.struck));
  }

  function isActive(c) {
    return !c.status.dead && !c.status.unconscious;
  }

  G.Character = {
    newCharacter, normalize, freshStatus,
    rank, skill, skillBudget, skillsSpent, skillsLeft, canRaiseSkill, canLowerSkill, raiseSkill, lowerSkill, attackSkill, defenseSkill, featSkill, featCount, featBudget, treeCount, tierCount, tierName, canTakeFeat, closedBy, parseReq, reqMet, canRemoveFeat, addFeat, removeFeat, reqText, roman,
    conditioning, attr, attrMax, combatAttr, armorInfo, armorPieces, armorAt, armorUniform, shieldInfo, shieldReady, wieldedWeapon, offhandWeapon,
    maxStamina, clampStamina, freshStamina, wearyBeat, wearyTime, coldLeft, coldWear, regen, fatigueShare, spdFactor, armorTicks, quickTicks, tempo, ticksFor, leadOf, moveTicks, squaresIn, pace, exposesMotion, modeOf, blowLabel, handsBusy, castingHands, weaponStrain, inRange, optionKey, strOffset, staminaCost, effectiveWeight, isLightWeapon,
    strBonus, weaponDamage, mainIndex, attackOptions, actionCost, ammoLeft, gearWarnings, tireless, webTax,
    sizeOf, wounds, boxes, woundLoad, mortalSev, destroySev, maxSevFrom, isDying, dyingBeats, severityOf, bleeding, bleedLoss, grit, painAt, woundEffect, worstAt, cannotStand, isDown, addWound, harm, mendWounds, bindWounds, potionUse, healAll, describeWounds,
    updateCondition, isActive, collapsed, comeRound, beatRegen,
    grapple, holding, isHeld, isPinned, inClinch,
    gearSources, gearSum, damageMult, weaponStrike, weaponTicksLess,
    TREES, ARMOR,
  };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
