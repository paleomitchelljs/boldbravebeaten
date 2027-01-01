/*
 * The world: everything a save file holds. DOM-free, so Node tests drive it.
 *
 *   world = { chars, partyIds, place, explore, maps, flags, quests, standing, rep, gold,
 *             supplies, pack, minutes, log, battle, … }
 *
 * Gold, supplies and the pack belong to the party. Supplies (bandages, arrows, bodkins, components)
 * are moved out to members when a fight starts and back afterward (see loadSupplies): never in both places.
 */
(function (G) {
  'use strict';
  const C = G.Character;
  const Items = G.Items;
  const CONFIG = G.CONFIG;

  const cfg = () => CONFIG.game;
  const content = () => G.Content.world;

  // ---- Characters ---------------------------------------------------------
  const LOOKS = {
    skin: ['#f0d2b4', '#e0b48a', '#c58f60', '#9a6a45', '#6d4630', '#4a2f22'],
    hair: ['#2a1c14', '#5a3a22', '#8a5a2c', '#b8893c', '#d9d2c4', '#8b2f1e', '#3a3f4a'],
    cloth: ['#7a5a3a', '#4f6b52', '#52607a', '#7a4f5a', '#6b5b7a', '#7a6d45'],
  };

  // spec: { name, attrs, kit, feats: [ids], spells: [ids], look: {sprite, tint (0-6), ...} }
  function makeCharacter(spec) { return build(spec).c; }
  function build(spec) {
    const kits = (content().start || {}).kits || [];
    const kit = kits.find((k) => k.id === spec.kit) || kits[0] || {};
    const c = C.newCharacter({ name: spec.name || 'Adventurer', base: spec.attrs, starterGear: false });
    c.inventory.gold = 0;
    c.inventory.bandages = 0;
    if (kit.armor) c.armor = Items.makeArmor(kit.armor, 'full', 'average');
    if (kit.shield) c.shield = Items.makeShield(kit.shield, 'wood', 'average');
    for (const [i, t] of [kit.wield, kit.sidearm].entries()) {
      if (!t) continue;
      const w = Items.makeWeapon(t, 'average');
      c.weapons.push(w);
      if (i === 0) c.wield = w.id; else c.sidearm = w.id;
    }
    const main = C.wieldedWeapon(c);
    if (main && G.DATA.WEAPONS[main.type].hands === 2) { c.shield = null; }
    if (kit.sidearm === 'parryingDagger') { c.offhand = c.sidearm; c.sidearm = null; }
    // A spec may name its own gear (item specs as in the loot tables) in place of the kit's, and start above level 1.
    const E = G.Economy;
    if (spec.armorItem !== undefined) c.armor = spec.armorItem ? E.makeFromSpec(spec.armorItem) : null;
    if (spec.shieldItem !== undefined) c.shield = spec.shieldItem ? E.makeFromSpec(spec.shieldItem) : null;
    if (spec.weaponItems) {
      c.weapons = spec.weaponItems.map(E.makeFromSpec);
      c.wield = c.weapons[0] ? c.weapons[0].id : null;
      c.sidearm = c.weapons[1] ? c.weapons[1].id : null;
      // A second weapon made for the off hand (a parrying dagger) is held there, as the kits do.
      if (c.weapons[1] && (G.DATA.WEAPONS[c.weapons[1].type] || {}).offhand) { c.offhand = c.sidearm; c.sidearm = null; }
    }
    if (spec.level > 1) { c.level = spec.level; c.xp = xpFor(spec.level); }
    if (spec.bonusFeats) c.bonusFeats = spec.bonusFeats;
    const taken = growAlongPlan(c, spec);
    c.spells = (spec.spells || []).slice();
    if (spec.companions) c.bonds = JSON.parse(JSON.stringify(spec.companions));
    // A hero sets out with CONFIG.magic.prep.start preps of each spell they know (OVERHAUL.md M3 D), or the spec's own
    // count (`preps`: {spell: n}).
    const own = spec.preps || {};
    if (G.Magic) for (const id of G.Magic.known(c)) { const n = own[id] != null ? own[id] : G.CONFIG.magic.prep.start; if (n > 0) G.Magic.addPrep(c, id, 0, n); }
    c.look = Object.assign({ skin: 1, hair: 1, cloth: 0, build: 1, sprite: null, tint: 0 }, spec.look || {}, { kit: spec.kit || (spec.look && spec.look.kit) || null });
    c.xp = xpFor(c.level || 1);
    c.control = 'manual';
    c.stamina = C.maxStamina(c);
    return { c, taken };
  }

  // Skills first: they unlock the feats. A hero's lists are a plan to grow by (start.yaml): skills are raised to
  // each stage's ranks in order (a map, or a list of maps), feats taken in order, while the level's points last.
  // Also what a hero who has levelled does in town along the same plan (sim/crawl.js --campaign). Returns the feats
  // held from the plan, in order.
  function growAlongPlan(c, spec) {
    for (const stage of [].concat(spec.skills || {})) for (const [k, n] of Object.entries(stage)) while (((c.skills || {})[k] || 0) < n && C.canRaiseSkill(c, k).ok) C.raiseSkill(c, k); // points put in, not what gear or a familiar adds
    const taken = [], seen = {};
    for (const f of spec.feats || []) {
      seen[f] = (seen[f] || 0) + 1; // the plan names a feat once a rank: its k-th mention is rank k
      if (C.rank(c, f) >= seen[f]) { taken.push(f); continue; }
      if (C.canTakeFeat(c, f).ok) { C.addFeat(c, f); taken.push(f); }
    }
    return taken;
  }

  // A hero's spec as they stand at their level (or `level`): the plan cut to the feats they hold, in order, and the
  // skills they have. The New Game editor works on this, so feats past the budget are not flagged as missing.
  function settle(spec, level) {
    const s = Object.assign({}, spec, level ? { level } : {});
    const { c, taken } = build(s);
    return Object.assign(s, { feats: taken, skills: Object.assign({}, c.skills) });
  }

  // The ready-made party in start.yaml (the New Game screen's quick start).
  // Members drawn with stock figures get a colour wash each, so they can be told apart; authored art is left as drawn.
  function presetParty() {
    return (((content().start || {}).presets) || []).map((p, i) => {
      const art = p.look && typeof p.look.sprite === 'string' && p.look.sprite.startsWith('art:');
      return Object.assign({}, p, { look: Object.assign({ skin: [1, 2, 0, 3][i % 4], hair: [1, 2, 4, 5][i % 4], cloth: i % 6, build: 1, sprite: null, tint: art ? 0 : [0, 2, 3, 1][i % 4] }, p.look || {}) });
    });
  }

  // Every hero a new game can begin with (New Game's portraits): the presets, then the recruits, each with a look.
  function heroes() {
    const S = content().start || {};
    const ids = new Set();
    return presetParty().concat((S.recruits || []).map((r) => Object.assign({}, r, { look: Object.assign({ skin: 1, hair: 1, cloth: 0, build: 1, sprite: null, tint: 0 }, r.look || {}) })))
      .filter((h) => !ids.has(h.id || h.name) && ids.add(h.id || h.name));
  }

  // A trial start (start.yaml trials): its party specs, each with its own look.
  function trialParty(id) {
    const t = ((content().start || {}).trials || []).find((x) => x.id === id);
    return t ? t.party.map((p) => Object.assign({}, p, { look: Object.assign({ skin: 1, hair: 1, cloth: 0, build: 1, sprite: null, tint: 0 }, p.look || {}) })) : [];
  }

  // The start cities (start.yaml starts): the one chosen (by id, else `start`, else the first), where it begins
  // ({to, arrive}: its own `go`, else the town record's `at`), and a world's home town (world.home).
  function startOf(id) {
    const S = content().start || {}, list = S.starts || [];
    return list.find((s) => s.id === id) || list.find((s) => s.id === S.start) || list[0] || null;
  }
  function startGo(id) {
    const s = startOf(id);
    if (!s) return null;
    if (s.go) return s.go;
    const at = ((content().places || {})[s.town] || {}).at;
    return at ? { to: at.place, arrive: { x: at.x, y: at.y } } : { to: s.town };
  }
  const homeOf = (world) => world.home || (startOf() || {}).town;
  // Where the heroes rise again: the start city that is home.
  const homePlace = (world) => (((content().places || {})[homeOf(world)] || {}).at || {}).place;
  const homeGo = (world) => startGo((((content().start || {}).starts || []).find((s) => s.town === homeOf(world)) || {}).id);

  function create(specs, opts) {
    opts = opts || {};
    const S = content().start || {};
    const world = {
      version: G.Save.VERSION, id: Items.uid('world'), created: Date.now(),
      chars: {}, partyIds: [],
      minutes: 8 * 60, day: 1,
      gold: S.gold != null ? S.gold : cfg().party.startGold,
      supplies: Object.assign({ bandages: 0, arrows: 0, bodkins: 0, components: {} }, S.supplies || {}),
      pack: { gear: [], goods: {} },
      flags: {}, quests: {}, standing: {}, factionsMet: {}, rep: { renown: 0, notoriety: 0 },
      home: (startOf(opts.start) || {}).town, place: (startOf(opts.start) || {}).town, location: null, explore: null, maps: {}, npcs: {},
      battle: null, log: [], stats: { kills: 0, fights: 0, rests: 0, deaths: 0 },
      secrets: [], settings: { autoRoll: 'all', aiEnemies: true, gmView: false },
    };
    for (const f of S.flags || []) world.flags[f] = true;
    for (const [id, n] of Object.entries(S.goods || {})) addGood(world, id, n);
    for (const spec of specs) {
      const c = makeCharacter(spec);
      world.chars[c.id] = c;
      world.partyIds.push(c.id);
      if (spec.arrows != null) world.supplies.arrows += spec.arrows;
      else if (spec.kit) { const k = (S.kits || []).find((x) => x.id === spec.kit); if (k && k.arrows) world.supplies.arrows += k.arrows; }
      for (const t of spec.trinkets || []) { addGood(world, t, 1); G.Equip.equipTrinket(world, c, t); }
      // A hero who starts in the party is not also waiting in the village to be recruited.
      if (spec.id) (world.recruited = world.recruited || {})[spec.id] = c.id;
    }
    if (G.Companions) G.Companions.ensure(world);
    for (const id of Object.keys(content().factions || {})) G.Factions.standing(world, id);
    if (opts.log !== false) logLine(world, `Your party arrives at ${((content().places || {})[(opts.go && opts.go.to) || (startGo(opts.start) || {}).to || world.place] || {}).name || world.place}.`, 'info');
    return world;
  }

  // ---- Party --------------------------------------------------------------
  const party = (world) => world.partyIds.map((id) => world.chars[id]).filter(Boolean);
  const living = (world) => party(world).filter((c) => !c.status.dead);
  const active = (world) => party(world).filter((c) => C.isActive(c));

  // ---- Log, time ----------------------------------------------------------
  function logLine(world, text, cls) {
    world.log.push({ day: world.day, t: Math.floor(world.minutes) % 1440, text, cls: cls || '' });
    if (world.log.length > 300) world.log.splice(0, world.log.length - 300);
    return text;
  }

  // Time passes. Awake (not opts.asleep), the party wears down (CONFIG.weariness.perHour); a line in the log when a
  // member's weariness passes a quarter or a half of their stamina.
  function advance(world, minutes, opts) {
    world.minutes += minutes;
    world.day = 1 + Math.floor(world.minutes / 1440);
    if (opts && opts.asleep) return;
    const cold = G.Explore && G.Explore.coldHere ? G.Explore.coldHere(world) : 0;
    for (const c of living(world)) {
      const was = (c.weary || 0) / C.freshStamina(c);
      if (!C.wearyTime(c, minutes, cold ? C.coldWear(c, cold) : 0)) continue;
      const now = c.weary / C.freshStamina(c);
      const mark = [0.5, 0.25].find((m) => was < m && now >= m);
      if (mark) logLine(world, `${c.name} is ${mark >= 0.5 ? 'worn out' : 'tiring'}${cold && C.coldLeft(c, cold) ? ' with the cold' : ''}: stamina tops out at ${C.maxStamina(c)} of ${C.freshStamina(c)} until a long rest.`, 'hurt');
    }
  }

  function clockText(world) {
    const m = Math.floor(world.minutes) % 1440;
    const h = Math.floor(m / 60);
    const part = h < 5 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night';
    return `Day ${world.day}, ${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')} (${part})`;
  }

  const isNight = (world) => { if (G.Calendar && G.Content.world.calendar) return G.Calendar.isNight(world); const h = Math.floor((world.minutes % 1440) / 60); return h < 5 || h >= 21; };

  // ---- Flags --------------------------------------------------------------
  const flag = (world, id) => !!world.flags[id];
  function setFlag(world, id, v) {
    if (v === false) delete world.flags[id]; else world.flags[id] = true;
  }

  // ---- Goods and supplies -------------------------------------------------
  const goodDef = (id) => (content().items || {}).goods && content().items.goods[id];

  function goodCount(world, id) {
    const g = goodDef(id);
    if (g && g.kind === 'supply' && g.engine) return world.supplies[g.engine] || 0;
    if (g && g.kind === 'component') return world.supplies.components[id] || 0;
    return world.pack.goods[id] || 0;
  }

  function addGood(world, id, n) {
    n = n == null ? 1 : n;
    const g = goodDef(id);
    if (!g) throw new Error('Unknown good: ' + id);
    if (g.kind === 'supply' && g.engine) world.supplies[g.engine] = (world.supplies[g.engine] || 0) + n * (g.per || 1);
    else if (g.kind === 'component') world.supplies.components[id] = (world.supplies.components[id] || 0) + n;
    else world.pack.goods[id] = (world.pack.goods[id] || 0) + n;
  }

  function removeGood(world, id, n) {
    n = n == null ? 1 : n;
    const g = goodDef(id);
    const need = n * ((g && g.per) || 1);
    if (goodCount(world, id) < need) return false;
    if (g && g.kind === 'supply' && g.engine) world.supplies[g.engine] -= need;
    else if (g && g.kind === 'component') world.supplies.components[id] -= n;
    else { world.pack.goods[id] -= n; if (world.pack.goods[id] <= 0) delete world.pack.goods[id]; }
    return true;
  }

  // Deal supplies to members at the start of a fight; collect them afterward. Dealing moves them out of the pool,
  // so each bandage, arrow and component is in exactly one place: the pool between fights, a member's hands in one.
  function loadSupplies(world) {
    const members = active(world);
    if (!members.length) return;
    collectSupplies(world); // anything still in hand from a fight that never closed
    const S = world.supplies;
    const deal = (total, targets, key) => {
      let i = 0;
      for (let n = 0; n < total; n++, i++) targets[i % targets.length].inventory[key] += 1;
    };
    deal(S.bandages, members, 'bandages');
    const archers = members.filter((c) => { const w = C.wieldedWeapon(c); return w && G.DATA.WEAPONS[w.type].ranged; });
    const shooters = archers.length ? archers : members;
    deal(S.arrows, shooters, 'arrows');
    deal(S.bodkins, shooters, 'bodkins');
    const casters = members.filter((c) => (c.spells || []).length || C.rank(c, 'ritualist'));
    const holders = casters.length ? casters : members;
    for (const [id, n] of Object.entries(S.components)) {
      for (let k = 0; k < n; k++) { const c = holders[k % holders.length]; c.inventory.components[id] = (c.inventory.components[id] || 0) + 1; }
    }
    S.bandages = 0; S.arrows = 0; S.bodkins = 0; S.components = {};
    // Potions out of the pack, round the members, to drink in the fight (Combat 'drink').
    let k = 0;
    for (const [id, n] of Object.entries(world.pack.goods)) {
      if ((goodDef(id) || {}).kind !== 'potion') continue;
      for (let j = 0; j < n; j++, k++) { const P = members[k % members.length].inventory; P.potions = P.potions || {}; P.potions[id] = (P.potions[id] || 0) + 1; }
      delete world.pack.goods[id];
    }
  }

  // Everything in members' hands back to the pool, added to whatever the pool gained meanwhile.
  function collectSupplies(world) {
    const S = world.supplies;
    for (const c of party(world)) {
      S.bandages += c.inventory.bandages || 0;
      S.arrows += c.inventory.arrows || 0;
      S.bodkins += c.inventory.bodkins || 0;
      for (const [id, n] of Object.entries(c.inventory.components || {})) if (n > 0) S.components[id] = (S.components[id] || 0) + n;
      c.inventory.bandages = 0; c.inventory.arrows = 0; c.inventory.bodkins = 0; c.inventory.components = {};
      for (const [id, n] of Object.entries(c.inventory.potions || {})) if (n > 0) addGood(world, id, n);
      c.inventory.potions = {};
      // Loose items picked up in a fight go to the pack.
      for (const it of c.inventory.items || []) world.pack.gear.push(it);
      c.inventory.items = [];
    }
  }

  // ---- XP and levels ------------------------------------------------------
  function levelFor(xp) {
    let L = 1;
    while (L < cfg().maxLevel && xp >= cfg().xpBase * L * (L + 1) / 2) L++;
    return L;
  }
  const xpFor = (level) => cfg().xpBase * (level - 1) * level / 2;

  function grantXP(world, amount) {
    const lines = [];
    if (!amount) return lines;
    const all = living(world), k = cfg().xpShare && all.length > cfg().xpShare ? cfg().xpShare / all.length : 1;
    amount = Math.max(1, Math.round(amount * k));
    for (const c of all) {
      c.xp = (c.xp || 0) + amount;
      const L = levelFor(c.xp);
      if (L > c.level) {
        c.level = L;
        lines.push(`${c.name} reaches level ${L}.`);
      }
    }
    lines.unshift(`+${amount} XP`);
    return lines;
  }

  // ---- Quests -------------------------------------------------------------
  const questDef = (id) => (content().quests || {})[id];

  function startQuest(world, id) {
    const q = questDef(id);
    if (!q || world.quests[id]) return null;
    for (const x of q.exclusive || []) if (world.quests[x] && !world.quests[x].done) world.quests[x].failed = true;
    world.quests[id] = { stage: 0, done: false, startedDay: world.day };
    return logLine(world, `New quest: ${q.name}.`, 'quest');
  }

  function giveReward(world, r, label) {
    const lines = [];
    if (!r) return lines;
    if (r.gold) { world.gold += r.gold; lines.push(`+${r.gold} gold`); }
    if (r.xp) lines.push(...grantXP(world, r.xp));
    for (const [f, d] of Object.entries(r.standing || {})) lines.push(...G.Factions.change(world, f, d, label));
    if (r.renown) { G.Factions.addRep(world, 'renown', r.renown); lines.push(`Renown +${r.renown}`); }
    if (r.notoriety) { G.Factions.addRep(world, 'notoriety', r.notoriety); lines.push(`Notoriety +${r.notoriety}`); }
    if (r.good) { addGood(world, r.good, r.n || 1); lines.push(`Received ${goodDef(r.good).name}`); }
    for (const f of r.flags || []) setFlag(world, f);
    return lines;
  }

  // Advance every active quest whose stage condition now holds. Returns log lines.
  function updateQuests(world) {
    const out = [];
    let changed = true;
    while (changed) {
      changed = false;
      for (const [id, st] of Object.entries(world.quests)) {
        const q = questDef(id);
        if (!q || st.done || st.failed) continue;
        const stage = q.stages[st.stage];
        if (stage && G.Cond.test(world, stage.done_when)) {
          st.stage += 1;
          changed = true;
          if (st.stage >= q.stages.length) {
            st.done = true;
            out.push(logLine(world, `Quest complete: ${q.name}.`, 'quest'));
            for (const l of giveReward(world, q.reward, q.name)) out.push(logLine(world, l, 'quest'));
          } else {
            out.push(logLine(world, `${q.name}: ${q.stages[st.stage].text}`, 'quest'));
          }
        }
      }
    }
    return out;
  }

  // ---- Per-place persistent state ------------------------------------------
  function mapState(world, placeId) {
    return world.maps[placeId] || (world.maps[placeId] = { seen: {}, ents: {} });
  }

  // ---- Death and defeat -----------------------------------------------------
  const wiped = (world) => active(world).length === 0;

  // Hero mode (the menu's checkbox; CONFIG.hero): world.hero marks every party member and companion as a hero.
  function syncHero(world) {
    const on = !!world.hero;
    for (const c of party(world)) { c.hero = on; if (c.companion) c.companion.hero = on; }
  }

  // Stamina back, bleeding settled, bandages used, wounds tended. Between fights, not a night's rest. A bleeding
  // wound takes a bandage (one a member) or is a step worse before it clots; then the party's best at Medicine tends
  // each wound not yet tended (wounds.tend), which can bring one who is down to.
  function breather(world) {
    loadSupplies(world);
    const members = living(world);
    let bandages = members.reduce((t, c) => t + (c.inventory.bandages || 0), 0);
    const T = CONFIG.wounds.tend;
    for (const c of members) {
      if (C.bleeding(c) > 0) {
        if (bandages > 0) {
          const holder = members.find((x) => x.inventory.bandages > 0);
          holder.inventory.bandages--; bandages--;
        } else for (const w of C.wounds(c)) if (w.bleed > 0) w.sev = Math.max(w.sev, Math.min(3, w.sev + 1));
        C.bindWounds(c);
      }
      const helpers = members.filter((x) => C.isActive(x) && G.Skills);
      for (const w of C.wounds(c).filter((x) => x.sev > 0 && !x.tended)) {
        w.tended = true;
        if (!helpers.length) continue;
        const r = G.Skills.bestCheck(helpers, 'medicine', T.tn + w.sev);
        if (r.ok) { w.sev -= 1; w.bleed = 0; }
      }
      c.wounds = C.wounds(c).filter((w) => w.sev > 0);
      for (const w of c.wounds) delete w.ongoing;
      C.updateCondition(c);
    }
    for (const c of party(world)) {
      if (c.status.dead) continue;
      // With CONFIG.afterBattle, stamina comes back only if the party stops to rest (restAndRepair).
      if (!CONFIG.afterBattle) c.stamina = C.maxStamina(c);
      c.status = Object.assign(C.freshStatus(), { dead: false });
      C.updateCondition(c);
    }
    collectSupplies(world);
  }

  // After a fight, one click: catch your breath and patch up the gear (CONFIG.afterBattle). Time
  // passes; stamina refills to the weary maximum; armor, shields and weapons get a share back
  // (Field Repair in the party doubles it). Returns what happened, line by line.
  function restAndRepair(world) {
    const A = CONFIG.afterBattle || { minutes: 15 };
    advance(world, A.minutes);
    const members = living(world);
    const handy = members.some((c) => C.rank(c, 'field_repair'));
    const frac = CONFIG.restRepairFraction * (handy ? 2 : 1);
    const lines = [`You stop for ${A.minutes >= 60 && A.minutes % 60 === 0 ? `${A.minutes / 60} hour${A.minutes === 60 ? '' : 's'}` : `${A.minutes} minutes`} to catch your breath and see to your gear.`];
    for (const c of members) {
      c.stamina = C.maxStamina(c);
      C.updateCondition(c);
      const mended = G.Recovery.mendGear(c, frac);
      if (mended.length) lines.push(`${c.name}: ${mended.join(' ')}`);
      if (c.weary) lines.push(`${c.name} is weary: stamina tops out at ${C.maxStamina(c)} of ${C.freshStamina(c)} until a long rest.`);
    }
    if (G.Companions) G.Companions.rest(world, false);
    for (const l of lines) logLine(world, l, 'info');
    return lines;
  }

  // ---- Recruits ------------------------------------------------------------
  // Heroes waiting in a place (start.yaml recruits, and the presets not picked for the party, which have a home square
  // too) who will join: to take a fallen member's place, or into an empty one.
  // PROVISIONAL (the user, 2026-11-09, for testing): a hero who falls is back at their home square, as their spec
  // stands, and can be recruited again, so play can go on for ever.
  // A hero with no home (neither `place` nor `pool`) is on New Game only: never waiting, unless they were picked and fell.
  const recruitDefs = () => heroes().filter((r) => r.id);
  const homeless = (r) => !r.place && !r.pool;
  const fallenHero = (world, id) => { const c = world.chars[(world.recruited || {})[id]]; return !!c && c.status.dead; };
  // A free walkable square near (x, y) in a place: nearest first, never the arrival square itself, none in `used`.
  function freeNear(placeId, x, y, used) {
    const stub = { place: placeId, maps: {} }, E = G.Explore;
    const ok = (px, py) => { const c = E.peek(stub, px, py); return !c.solid && !['enter', 'stairs', 'trap', 'door', 'water', 'wall', 'rock'].includes(c.kind) && !used.some((u) => u[0] === px && u[1] === py); };
    for (let r = 2; r <= 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && ok(x + dx, y + dy)) return [x + dx, y + dy];
    return [x, y];
  }
  // Where a hero waits: their own home square; the pool heroes (and any who fell) wait at home, the start town,
  // each on a free square near its own.
  function siteOf(world, r, used) {
    const home = (r.pool || fallenHero(world, r.id)) ? (content().places[homeOf(world)] || {}).at : null;
    if (home) return { place: home.place, at: freeNear(home.place, home.x, home.y, used) };
    return { place: r.place, at: r.at };
  }
  // Can this hero be asked now? Their `join` condition (conditions.js) must hold; the fallen who have earned it are
  // not asked twice. `fee` gold goes on the table unless `feeFree` holds.
  function joinCheck(world, r) {
    if (fallenHero(world, r.id) || !r.join || G.Cond.test(world, r.join)) return { ok: true };
    return { ok: false, reason: `${r.name} will not come yet.` };
  }
  function recruits(world, placeId) {
    const taken = world.recruited || {}, used = [], out = [];
    for (const r of recruitDefs()) {
      if (taken[r.id] ? !fallenHero(world, r.id) : homeless(r)) continue;
      const site = siteOf(world, r, used);
      used.push(site.at);
      if (!placeId || site.place === placeId) out.push(Object.assign({}, r, site, { canJoin: joinCheck(world, r).ok }));
    }
    return out;
  }
  // What a recruit could do for this party: the fallen they could replace, and whether there is an empty place.
  function recruitOptions(world) {
    const fallen = party(world).filter((c) => c.status.dead);
    return { fallen, room: world.partyIds.length < cfg().party.size };
  }
  function recruit(world, id, replaceId, opts) {
    const spec = recruitDefs().find((r) => r.id === id);
    if (!spec || (homeless(spec) && !(world.recruited || {})[id])) return { ok: false, reason: 'No one by that name.' };
    if ((world.recruited || {})[id] && !fallenHero(world, id)) return { ok: false, reason: `${spec.name} is already with you.` };
    const rising = opts && opts.rise;
    if (!rising) { const j = joinCheck(world, spec); if (!j.ok) return j; }
    const fee = !rising && !fallenHero(world, id) && spec.fee && !(spec.feeFree && G.Cond.test(world, spec.feeFree)) ? spec.fee : 0;
    if (fee && world.gold < fee) return { ok: false, reason: `${spec.name} wants ${fee} gold.` };
    let slot = -1;
    if (replaceId) {
      slot = world.partyIds.indexOf(replaceId);
      const gone = world.chars[replaceId];
      if (slot < 0 || !gone || !gone.status.dead) return { ok: false, reason: 'You can replace only a fallen member.' };
    } else if (world.partyIds.length >= cfg().party.size) return { ok: false, reason: 'The party is full.' };
    // They join at the party's level (the highest among the living), grown along their own plan.
    const level = Math.max(spec.level || 1, (opts && opts.level) || 0, ...living(world).map((x) => x.level || 1));
    const c = makeCharacter(Object.assign({}, spec, { level, look: Object.assign({ skin: 1, hair: 1, cloth: 0, build: 1, sprite: null, tint: 0 }, spec.look || {}) }));
    world.chars[c.id] = c;
    if (slot >= 0) {
      const gone = world.chars[replaceId];
      world.partyIds[slot] = c.id;
      world.fallen = (world.fallen || []).concat(replaceId);
      logLine(world, `${c.name} takes ${gone.name}'s place in the party.`, 'info');
    } else {
      world.partyIds.push(c.id);
      logLine(world, `${c.name} joins the party.`, 'info');
    }
    if (spec.arrows) world.supplies.arrows += spec.arrows;
    world.gold -= fee;
    (world.recruited = world.recruited || {})[id] = c.id;
    if (G.Companions) G.Companions.ensure(world);
    return { ok: true, char: c };
  }

  // Everyone fell (the same testing rule): the heroes among the dead rise in the village, in their own places in the
  // party, and the party goes on from there. Returns the names of those who came back.
  function respawnAll(world) {
    const back = [];
    for (const [id, cid] of Object.entries(world.recruited || {})) {
      if (!fallenHero(world, id) || !world.partyIds.includes(cid)) continue;
      const res = recruit(world, id, cid, { level: world.chars[cid].level, rise: true });
      if (res.ok) back.push(res.char.name);
    }
    return back;
  }

  G.World = {
    LOOKS, makeCharacter, growAlongPlan, settle, presetParty, heroes, trialParty, startOf, startGo, homeOf, homePlace, homeGo, create, party, living, active,
    logLine, advance, clockText, isNight,
    flag, setFlag,
    goodDef, goodCount, addGood, removeGood, loadSupplies, collectSupplies,
    levelFor, xpFor, grantXP,
    questDef, startQuest, updateQuests, giveReward,
    mapState, wiped, syncHero, breather, restAndRepair,
    recruits, recruitOptions, recruit, respawnAll,
  };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
