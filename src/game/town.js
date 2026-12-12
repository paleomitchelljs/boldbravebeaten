/*
 * What happens in town and in camp: resting, healing, raising the dead, training, using goods.
 * DOM-free. The only random rolls are the engine's heal rolls, taken automatically.
 */
(function (G) {
  'use strict';
  const C = G.Character;
  const R = G.Rand;
  const W = G.World;
  const E = G.Economy;

  const autoRoller = async (req) => Array.from({ length: req.count }, () => R.d(req.sides));

  // Rest everyone: stamina, a daily heal roll, partial repairs. 'inn' costs gold and reaches morning;
  // 'camp' is eight hours in the dark and may bring visitors (see rest()).
  async function sleep(world, mode) {
    const lines = [];
    const members = W.living(world);
    const tender = members.slice().sort((a, b) => C.rank(b, 'wound_tending') - C.rank(a, 'wound_tending'))[0] || null;
    W.loadSupplies(world);
    for (const c of members) {
      const t = tender && tender.id !== c.id && C.isActive(tender) ? tender : (C.rank(c, 'wound_tending') ? c : null);
      const out = await G.Recovery.longRest(c, { tender: t, town: mode === 'inn' }, autoRoller);
      lines.push(...out.filter((l) => !l.startsWith('Stamina restored')).map((l) => `${c.name}: ${l}`));
    }
    W.collectSupplies(world);
    for (const c of W.party(world)) if (!c.status.dead && C.attr(c, 'CON') <= 0) c.status.dead = true;
    // Companions rest too; in town a lost one is replaced.
    if (G.Companions) { G.Companions.rest(world, true); lines.push(...G.Companions.ensure(world, { town: mode === 'inn' })); }
    if (mode === 'inn') {
      const m = world.minutes % 1440;
      W.advance(world, m < 8 * 60 ? 8 * 60 - m : 1440 - m + 8 * 60, { asleep: true });
    } else W.advance(world, 8 * 60, { asleep: true });
    if (G.Explore) G.Explore.settleClock(world);
    world.stats.rests++;
    return lines;
  }

  async function innRest(world) {
    const cost = E.innCost(world);
    if (world.gold < cost) return { ok: false, reason: `A night costs ${cost} gold.` };
    world.gold -= cost;
    const lines = await sleep(world, 'inn');
    W.logLine(world, `You sleep at the inn (${cost} gold).`, 'info');
    return { ok: true, lines };
  }

  // Camp in a dungeon. Returns { ok, lines } or { interrupted: spec, surprise }.
  async function campRest(world) {
    const p = G.Explore.place(world);
    // Camp Craft (feat): a camp found half as often.
    const wander = G.CONFIG.game.camp.wanderingChance * (W.active(world).some((c) => C.rank(c, 'camp_craft')) ? 0.5 : 1);
    if (!world.peaceful && R.chance(wander)) {
      const w = G.Explore.wanderingFor(world);
      if (w && !w.nothing) {
        // The member with the best eyes keeps the watch.
        const r = G.Skills.bestCheck(W.active(world), 'perception', 8, 0);
        W.advance(world, 3 * 60);
        G.Explore.settleClock(world);
        return { interrupted: { foes: w.foes, text: w.text, name: 'Camp attacked' }, surprise: r.ok ? null : 'party', check: r };
      }
    }
    const lines = await sleep(world, 'camp');
    W.logLine(world, 'You camp and rest.', 'info');
    return { ok: true, lines };
  }

  // A fight lost but not to the last life: the fallen are found, robbed and left. Whoever is not
  // dead wakes in town three days later, lighter by half their gold.
  function leftForDead(world) {
    const survivors = W.living(world);
    if (!survivors.length) return { ok: false };
    const lost = Math.floor(world.gold / 2);
    world.gold -= lost;
    W.advance(world, 3 * 1440, { asleep: true });
    const home = W.homeOf(world);
    world.battle = null; world.parley = null;
    G.Explore.leave(world, home);
    for (const c of survivors) {
      c.status = C.freshStatus();
      C.bindWounds(c);
      C.harm(c, 1, 'torso', 'beaten');
      c.stamina = C.maxStamina(c);
      C.updateCondition(c);
    }
    const where = (G.Content.world.places[home] || {}).name || 'town';
    W.logLine(world, `You wake in ${where} three days later. Someone took ${lost} gold for the trouble.`, 'hurt');
    return { ok: true, lost };
  }

  // Nobody left standing (PROVISIONAL, the user, 2026-11-09, for testing): the heroes among the dead rise where they
  // wait to be recruited (World.respawnAll), three days on and half the gold gone. The caller takes them to World.homeGo. Returns { ok, back: [names] }.
  function riseAgain(world) {
    const back = W.respawnAll(world);
    if (!W.living(world).length) return { ok: false, back };
    const lost = Math.floor(world.gold / 2);
    world.gold -= lost;
    W.advance(world, 3 * 1440, { asleep: true });
    world.explore = null; world.location = null; world.battle = null; world.parley = null;
    W.logLine(world, `${back.join(', ')} ${back.length === 1 ? 'is' : 'are'} back in ${(G.Content.world.places[W.homeOf(world)] || {}).name || 'the village'} three days later. ${lost} gold went missing on the way.`, 'hurt');
    return { ok: true, back, lost };
  }

  // ---- Temple ---------------------------------------------------------------------------
  function heal(world, c, service) {
    const cost = E.healCost(world, c, service);
    if (!C.woundLoad(c) && c.stamina >= C.maxStamina(c)) return { ok: false, reason: 'Nothing to heal.' };
    if (world.gold < cost) return { ok: false, reason: `That costs ${cost} gold.` };
    world.gold -= cost;
    C.healAll(c);
    c.stamina = C.maxStamina(c);
    c.status = Object.assign(C.freshStatus(), { dead: c.status.dead });
    C.updateCondition(c);
    if (cost && service && service.faction) G.Factions.change(world, service.faction, 0.5, null, true);
    W.logLine(world, `${c.name} is tended${cost ? ` (${cost} gold)` : ''}.`, 'info');
    return { ok: true, cost };
  }

  function raise(world, c, service) {
    if (!c.status.dead) return { ok: false, reason: 'They are not dead.' };
    if (service && service.faction && G.Factions.standing(world, service.faction) < 25) return { ok: false, reason: 'The Lantern does not raise strangers (needs Friendly standing).' };
    const cost = E.raiseCost(c);
    if (world.gold < cost) return { ok: false, reason: `That costs ${cost} gold.` };
    world.gold -= cost;
    c.status = C.freshStatus();
    c.wounds = [{ place: 'torso', sev: 2, kind: 'raised', bleed: 0, pts: 4 }]; // the price: they come back barely
    c.stamina = Math.max(1, Math.floor(C.maxStamina(c) / 2));
    C.updateCondition(c);
    W.logLine(world, `${c.name} is called back (${cost} gold).`, 'info');
    return { ok: true, cost };
  }

  // ---- Training ------------------------------------------------------------------------------
  // Training costs nothing (the user, 2026-11-07): a feat the character can take, they take.
  function trainable(c, id, opts) {
    const f = G.DATA.FEATS[id];
    const chk = C.canTakeFeat(c, id);
    return { ok: chk.ok && f.auto, reason: !f.auto ? 'Not yet in the game' : chk.reason };
  }

  function train(world, c, id, opts) {
    const t = trainable(c, id, opts);
    if (!t.ok && !(opts && opts.bench)) return { ok: false, reason: t.reason };
    C.addFeat(c, id);
    W.logLine(world, `${c.name} trains ${G.DATA.FEATS[id].name}.`, 'info');
    return { ok: true };
  }

  // ---- Using goods ------------------------------------------------------------------------------
  function useGood(world, id, c) {
    const g = W.goodDef(id);
    if (!g) return { ok: false, reason: 'Unknown item' };
    if (W.goodCount(world, id) < 1) return { ok: false, reason: 'None left' };
    const lines = [];
    if (g.kind === 'potion' || (g.kind === 'supply' && g.use)) {
      const u = g.use || {};
      if (u.heal) { if (!C.woundLoad(c)) return { ok: false, reason: `${c.name} is unhurt.` }; const n = C.mendWounds(c, 1, u.heal); lines.push(`${c.name}'s wounds mend ${n} step${n === 1 ? '' : 's'}.`); }
      if (u.cure === 'bleeding') { if (!C.bleeding(c)) return { ok: false, reason: 'Not bleeding.' }; C.bindWounds(c); lines.push(`${c.name}'s bleeding stops.`); }
      if (u.cure === 'poison') { c.status.conds = (c.status.conds || []).filter((x) => !['venom', 'plague', 'poisoned', 'diseased'].includes(x.key)); lines.push(`${c.name} is cleansed.`); }
      if (u.repair) {
        const items = [c.shield].filter(Boolean).concat(G.Character.armorPieces(c)).concat(c.weapons.filter((x) => G.Items.weaponMaxDurability(x) && !G.Items.weaponBroken(x)));
        if (!items.length) return { ok: false, reason: 'Nothing to repair.' };
        for (const it of items) {
          const max = it.kind === 'armor' ? G.Items.armorMaxDurability(it) : it.kind === 'shield' ? G.Items.shieldStats(it).maxDurability : G.Items.weaponMaxDurability(it);
          const cur = it.durability == null ? max : it.durability;
          it.durability = Math.min(max, cur + Math.ceil(max * u.repair));
        }
        lines.push(`${c.name}'s gear is patched up.`);
      }
      W.removeGood(world, id, 1);
    } else if (g.kind === 'oil') {
      // Worked into the weapon in hand; a fresh coat replaces what is left of an old one.
      const wpn = C.wieldedWeapon(c);
      if (!wpn || !g.coat) return { ok: false, reason: `${c.name} has no weapon in hand.` };
      wpn.coat = { good: id, name: g.name, slay: g.coat.slay || [], hits: g.coat.hits || 1 };
      lines.push(`${c.name} works the ${g.name.toLowerCase()} into the ${G.Items.itemName(wpn)} (${wpn.coat.hits} blows).`);
      W.removeGood(world, id, 1);
    } else if (g.kind === 'book' && g.text) {
      // Something to read, not to learn from: it stays in the pack.
      lines.push(g.text);
      for (const f of g.sets || []) W.setFlag(world, f);
    } else if (g.kind === 'book') {
      if (g.teaches && g.teaches.spells) {
        const S = G.CONFIG.magic.book.spells;
        // Copied, not used up (OVERHAUL.md M5): each spell takes CONFIG.magic.copy minutes and goods (ink, paper), as
        // many as the goods allow. A signature needs its school's feat (Magic.cannotLearn).
        if (world.battle) return { ok: false, reason: 'Not in a fight.' };
        const fresh = g.teaches.spells.filter((x) => !(c.spells || []).includes(x));
        if (!fresh.length) return { ok: false, reason: `${c.name} already knows what it teaches.` };
        const why = fresh.map((x) => G.Magic.cannotLearn(c, x)).filter(Boolean);
        const can = fresh.filter((x) => !G.Magic.cannotLearn(c, x));
        if (!can.length) return { ok: false, reason: why[0] };
        const K = G.CONFIG.magic.copy;
        const afford = () => Object.entries(K.goods).every(([q, n]) => W.goodCount(world, q) >= n);
        const got = [];
        for (const x of can) {
          if (!afford()) break;
          for (const [q, n] of Object.entries(K.goods)) W.removeGood(world, q, n);
          got.push(x);
        }
        const need = Object.entries(K.goods).map(([q, n]) => `${n} ${W.goodDef(q).name.toLowerCase()}`).join(' and ');
        if (!got.length) return { ok: false, reason: `Copying a spell takes ${need}.` };
        c.spells = (c.spells || []).concat(got);
        W.advance(world, got.length * K.minutes);
        lines.push(`${c.name} copies ${got.map((x) => S[x].name).join(' and ')} from the ${g.name.toLowerCase()} (${got.length * K.minutes} minutes).`);
        if (got.length < can.length) lines.push(`Out of ink or paper: ${can.length - got.length} left uncopied.`);
        for (const w of why) lines.push(w);
      }
      for (const s of g.reveals || []) { W.setFlag(world, s); lines.push('You work out what the marks mean.'); }
      if (!g.teaches) W.removeGood(world, id, 1);
    } else return { ok: false, reason: 'It does nothing on its own.' };
    for (const l of lines) W.logLine(world, l, 'info');
    return { ok: true, lines };
  }

  // ---- Preps (docs/magic/OVERHAUL.md M3) ---------------------------------------------------------------------
  // Out of a fight: a caster who knows the spell makes `n` preps of it from the party's components (Magic.prepPlan:
  // `choice`, a good id a unit, picks stand-ins), and the time passes. Each prep is planned on what is left.
  // Every good the party holds that serves as a component: {goodId: n} (component goods sit in the supplies,
  // parts such as venom or troll blood in the pack).
  function componentStock(world) {
    const out = {};
    for (const [g, n] of Object.entries(world.supplies.components || {})) if (n > 0 && G.Items.componentOf(g)) out[g] = n;
    for (const [g, n] of Object.entries(world.pack.goods || {})) if (n > 0 && G.Items.componentOf(g)) out[g] = (out[g] || 0) + n;
    return out;
  }

  // `form`: a potion, scroll or talisman (Magic.cannotForm), for anyone to use.
  function prep(world, c, id, choice, n, form) {
    const M = G.Magic;
    n = Math.max(1, n || 1);
    if (!M.knows(c, id)) return { ok: false, reason: `${c.name} doesn't know that spell.` };
    if (form && M.cannotForm(c, id, form)) return { ok: false, reason: M.cannotForm(c, id, form) };
    if (c.status.dead || !C.isActive(c)) return { ok: false, reason: `${c.name} can't work now.` };
    const name = (form ? `${G.CONFIG.magic.forms[form].name.toLowerCase()} of ` : '') + M.spellDef(id).name;
    const made = [];
    let minutes = 0;
    for (let i = 0; i < n; i++) {
      const plan = M.prepPlan(c, id, componentStock(world), choice, form);
      if (plan.short.length) { if (!made.length) return { ok: false, reason: `Short of ${plan.short.join(', ')}.` }; break; }
      for (const g of plan.use) if (g !== 'waived') W.removeGood(world, g, 1);
      made.push(M.addPrep(c, id, plan.boost, 1, form, plan.with));
      minutes += plan.minutes;
    }
    W.advance(world, minutes);
    const boosts = made.map((k) => M.parseKey(k).boost).filter(Boolean);
    const line = `${c.name} prepares ${made.length} ${name}${made.length > 1 ? 's' : ''}${boosts.length ? ` (boosted ${boosts.map((b) => '+' + b).join(', ')})` : ''}: ${minutes} minutes.`;
    W.logLine(world, line, 'info');
    return { ok: true, made: made.length, minutes, lines: [line] };
  }

  // Spend component units ([{kind, grade}]) from the party's stock, each the least good that serves it (an exact grade
  // first). Nothing spent if any is short: returns why, else null.
  function spendUnits(world, units) {
    const stock = componentStock(world);
    const use = [], short = [];
    for (const u of units) {
      const ok = (x, exact) => stock[x] > 0 && (exact ? G.Items.componentServes(x, u.kind, u.grade) === 0 : G.Items.componentServes(x, u.kind, u.grade) != null);
      const g = Object.keys(stock).find((x) => ok(x, true)) || Object.keys(stock).find((x) => ok(x, false));
      if (!g) { short.push(u.kind); continue; }
      stock[g]--; use.push(g);
    }
    if (short.length) return `Short of ${[...new Set(short)].join(', ')}.`;
    for (const g of use) W.removeGood(world, g, 1);
    return null;
  }

  // Magic laid on the map (OVERHAUL.md M7; CONFIG.magic.lay): where the party stands, out of a fight. A rune or a ward
  // zone spends one of `c`'s preps of that shape (`key`); a circle spends components. world.laid holds it till
  // `lasts` runs out or a rune springs.
  function lay(world, c, kind, key) {
    const L = G.CONFIG.magic.lay, K = L.kinds[kind], M = G.Magic;
    if (!K) return { ok: false, reason: 'Nothing to lay.' };
    if (world.battle) return { ok: false, reason: 'Not in a fight.' };
    if (!world.explore) return { ok: false, reason: 'Only out on the map.' };
    if (!C.rank(c, K.feat)) return { ok: false, reason: `${c.name} lacks ${(G.DATA.FEATS[K.feat] || {}).name || K.feat}.` };
    let spell = null, boost = 0;
    if (K.shape) {
      const p = key && M.parseKey(key);
      if (!p || p.form || !M.knows(c, p.id) || M.spellDef(p.id).shape !== K.shape) return { ok: false, reason: `Choose a ${K.shape} ${c.name} has prepped.` };
      if (!M.spendPrep(c, key)) return { ok: false, reason: `${c.name} has none prepped.` };
      spell = p.id; boost = p.boost;
    } else {
      const why = spendUnits(world, K.units.map((u) => { const [k, g] = u.split('/'); return { kind: k, grade: g ? +g : 1 }; }));
      if (why) return { ok: false, reason: why };
    }
    W.advance(world, K.minutes);
    (world.laid = world.laid || []).push({ id: G.Items.uid('lay'), kind, owner: c.id, spell, boost, place: world.place, x: world.explore.x, y: world.explore.y, until: world.minutes + L.lasts });
    const line = `${c.name} lays a ${K.name.toLowerCase()}${spell ? ` (${M.spellDef(spell).name})` : ''} here: ${K.minutes} minutes; it lasts a day${kind === 'rune' ? ' or till sprung' : ''}.`;
    W.logLine(world, line, 'info');
    return { ok: true, lines: [line] };
  }
  const laidHere = (world) => (world.laid || []).filter((l) => l.until > world.minutes);

  // Charge Item (OVERHAUL.md M6): put charges of a known spell into an item `c` wears or holds (an armor piece, a
  // shield, a weapon, a trinket): charges × the prep's time and components (no stand-in boost). A fresh charge replaces
  // an old one. Anyone wielding it uses it.
  function chargeItem(world, c, item, id) {
    const M = G.Magic;
    const n = M.chargeRoom(c);
    if (!n) return { ok: false, reason: `${c.name} lacks Charge Item.` };
    if (!M.knows(c, id)) return { ok: false, reason: `${c.name} doesn't know that spell.` };
    if (!item) return { ok: false, reason: 'No item.' };
    const why = spendUnits(world, [].concat(...Array.from({ length: n }, () => M.unitsOf(id))));
    if (why) return { ok: false, reason: why };
    const minutes = n * M.prepMinutes(c, id);
    W.advance(world, minutes);
    item.charged = { spell: id, n };
    const line = `${c.name} charges the ${G.Items.itemName(item)} with ${n} ${M.spellDef(id).name}: ${minutes} minutes.`;
    W.logLine(world, line, 'info');
    return { ok: true, lines: [line], minutes };
  }

  // Bind Item (OVERHAUL.md M8): a known spell bound into an item for good (CONFIG.magic.bind): cost x its prep's
  // components and time, and a gem of its tier's grade. A fresh binding replaces an old one.
  function bindItem(world, c, item, id) {
    const M = G.Magic, K = G.CONFIG.magic.bind;
    if (!C.rank(c, 'bind_item')) return { ok: false, reason: `${c.name} lacks Bind Item.` };
    if (!M.knows(c, id)) return { ok: false, reason: `${c.name} doesn't know that spell.` };
    if (!item) return { ok: false, reason: 'No item.' };
    const units = [].concat(...Array.from({ length: K.cost }, () => M.unitsOf(id)), [{ kind: 'gem', grade: M.bindGem(id) }]);
    const why = spendUnits(world, units);
    if (why) return { ok: false, reason: why };
    const minutes = K.cost * M.prepMinutes(c, id);
    W.advance(world, minutes);
    item.bound = { spell: id };
    delete item.charged;
    const line = `${c.name} binds ${M.spellDef(id).name} into the ${G.Items.itemName(item)} for good: ${Math.round(minutes / 60)} hours.`;
    W.logLine(world, line, 'info');
    return { ok: true, lines: [line], minutes };
  }

  // A potion, scroll or talisman handed to another member (a personal prep stays with its maker).
  function givePrep(world, from, to, key) {
    const M = G.Magic;
    if (!M.parseKey(key).form) return { ok: false, reason: 'Only its maker can cast a prep.' };
    if (!M.spendPrep(from, key)) return { ok: false, reason: `${from.name} has none.` };
    to.preps = to.preps || {};
    to.preps[key] = (to.preps[key] || 0) + 1;
    return { ok: true };
  }

  // A faction pays for dead members of another once you stand well enough with it (rules.yaml game.bounty:
  // {on, payer, gold, minStanding, standingPer}).
  const bountyCfg = () => Object.assign({ on: null, payer: null, gold: 15, minStanding: 10, standingPer: 0.5 }, G.CONFIG.game.bounty || {});
  function bountyDue(world) { return world.bounty || 0; }
  function collectBounty(world) {
    const B = bountyCfg();
    const n = world.bounty || 0;
    const payer = B.payer && G.Factions.defs()[B.payer] ? G.Factions.defs()[B.payer].name : 'The payer';
    if (!n || !B.payer) return { ok: false, reason: 'No bounty to collect.' };
    if (G.Factions.standing(world, B.payer) < B.minStanding) return { ok: false, reason: `${payer} pays bounties only to its friends (standing ${B.minStanding}).` };
    world.bounty = 0;
    world.gold += n * B.gold;
    const lines = G.Factions.change(world, B.payer, n * B.standingPer, 'bounties');
    W.logLine(world, `${payer} pays ${n * B.gold} gold for ${n} outlaw${n > 1 ? 's' : ''}.`, 'info');
    return { ok: true, gold: n * B.gold, lines };
  }

  G.Town = { leftForDead, riseAgain, bountyCfg, bountyDue, collectBounty, autoRoller, sleep, innRest, campRest, heal, raise, trainable, train, useGood, prep, givePrep, chargeItem, bindItem, spendUnits, lay, laidHere, componentStock };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
