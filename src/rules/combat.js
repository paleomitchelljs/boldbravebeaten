/*
 * Combat engine: the clock, actions, reactions, resolution, damage.
 *
 * Terms (OVERHAUL.md (git history) step F; CONFIG.clock):
 *   Tick      the unit of time. Every fighter has a clock, in ticks; whoever's clock is lowest acts next.
 *   Action    one thing done: its ticks go on the actor's clock. Its lead passes before it takes effect (a quick
 *             thrust has next to none; a Powerful blow, a drawn bow, a gathered spell a real one, in which others act and
 *             the fighter is committed), its recovery after.
 *   Reaction  something done out of turn, its ticks on the reactor's clock: a block, parry or dodge when a blow comes,
 *             an opportunity strike at a foe entering, leaving or stepping within your reach, a riposte, a cover. A
 *             fighter more than `overreach` ticks ahead of now can't react.
 *   Beat      every `beat` ticks the timeline (no fighter) runs what happens over time: bleeding, regeneration,
 *             conditions' durations, terrain, holds, auras, groups joining, getting away.
 *
 * So answering costs time: several attackers wear a defender down by pushing their clock out of reach of their own
 * next action, and a defender chooses between answering and acting.
 *
 * Every die roll goes through an async io.roller(request) and every reaction through an async
 * io.react(request), so the UI can ask the player, or the AI can decide.
 */
(function (G) {
  'use strict';
  const CONFIG = G.CONFIG;
  const { WEAPONS, MOTIONS, ACTIONS } = G.DATA;
  const C = G.Character;
  const Items = G.Items;

  const GRAPPLE_STEPS = ['clinch', 'grapple', 'pin', 'throw', 'break'];
  const FEAT_OTHER = ['vanish', 'feign', 'rally', 'command', 'rouse', 'cauterize'];
  // A good's record (items.yaml goods), through Content.
  const goodDef = (id) => (((G.Content && G.Content.world.items) || {}).goods || {})[id];
  const ATTACK_TYPES = ['strike', 'trip', 'disarm', 'shove'].concat(GRAPPLE_STEPS);
  // Defences are reactions: taken when a blow comes, paid from the defender's AP.
  const DEFENSE_TYPES = ['block', 'parry', 'dodge', 'offParry'];

  // ---- Encounter setup ---------------------------------------------------
  function createEncounter(name, ids, chars, w, h) {
    const enc = {
      id: Items.uid('enc'), name: name || 'Encounter', round: 0, phase: 'setup',
      ids: ids.slice(), grid: { w: w || 10, h: h || 8 }, pos: {},
      now: 0, beat: 0, nextBeat: CONFIG.clock.beat, clock: {}, tie: {}, pending: [], committed: {}, waits: {}, actor: null,
      decls: [], seq: 0, log: [], struck: {}, fortressUsed: {}, startedAt: Date.now(),
    };
    bind(enc, chars);
    autoPlace(enc, chars);
    return enc;
  }

  function autoPlace(enc, chars) {
    const party = enc.ids.filter((id) => chars[id].side === 'party');
    const foes = enc.ids.filter((id) => chars[id].side !== 'party');
    const midY = Math.floor(enc.grid.h / 2);
    const place = (list, x) => {
      list.forEach((id, i) => {
        const off = i % 2 === 0 ? i / 2 : -Math.ceil(i / 2);
        let y = midY + off;
        let col = x;
        if (y < 0 || y >= enc.grid.h) {
          y = ((y % enc.grid.h) + enc.grid.h) % enc.grid.h;
          col = x + (x === 1 ? 1 : -1);
        }
        enc.pos[id] = { x: col, y };
      });
    };
    place(party, 1);
    place(foes, enc.grid.w - 2);
  }

  // Distance for reach, range, radii and every "within n squares" (the overhaul, step B): rounded Euclidean. Reach 1 is
  // the eight squares around; reach 2 leaves out the far corners (2, 2); reach 3 the squares past (3, 2).
  function dist(a, b) {
    return Math.round(Math.hypot(a.x - b.x, a.y - b.y));
  }

  // Squares walked from a to b on open ground: every second diagonal step counts two (Terrain.costMap and pathCost
  // count a walk round walls the same way, so a straight walk there costs what this says).
  function steps(a, b) {
    const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
    return Math.max(dx, dy) + Math.floor(Math.min(dx, dy) / 2);
  }

  // The characters of an encounter, for rules that ask who stands where but are reached without them (a defence's
  // numbers: flanked). Set wherever the engine is given both (createEncounter, begin, legalActions, a defence).
  const rosters = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function bind(enc, chars) {
    if (rosters && enc && chars) rosters.set(enc, chars);
  }

  // ---- Flanking (the overhaul, step B; CONFIG.flank) ------------------------------------------------
  // No facing. A defender meeting a blow is flanked when another foe on its feet that threatens them stands on the far
  // side: the bearings from the defender to the attacker and to that foe more than 120° apart (three of the eight
  // squares round them are "behind" any one). A foe whose way in is covered, the square beside the defender towards it
  // holding a wall or a standing ally of theirs, doesn't count (a spear reaching over a friend's shoulder). A wall at
  // the back covers by leaving no square there to stand on; a corner leaves no two squares far enough apart.

  // Could foe f strike at someone standing at `at`, from where f stands? On its feet, free, a melee blow that reaches.
  function threatens(enc, chars, f, at) {
    if (!f || !C.isActive(f) || f.status.prone || isGrappled(f) || C.inClinch(f) || !enc.pos[f.id]) return false;
    const d = dist(enc.pos[f.id], at);
    if (!C.attackOptions(f).some((o) => !o.ranged && !o.spell && C.inRange(o, d))) return false;
    return !(d >= 2 && G.Terrain && enc.tiles && G.Terrain.lineCheck(enc, enc.pos[f.id], at, 'melee').blocked);
  }

  // Bearings from `at` to p and to q more than 120° apart.
  function opposite(at, p, q) {
    const ux = p.x - at.x, uy = p.y - at.y, vx = q.x - at.x, vy = q.y - at.y;
    return ux * vx + uy * vy < -0.5 * Math.hypot(ux, uy) * Math.hypot(vx, vy);
  }

  // Is the way from `at` towards p covered for someone of `side` (a wall, or a standing ally, on the square beside them)?
  function covered(enc, chars, side, at, p, self) {
    const q = G.Terrain ? G.Terrain.between(at, p)[0] : null;
    if (!q) return false;
    if (G.Terrain && enc.tiles && (G.Terrain.has(enc, q.x, q.y, 'wall') || G.Terrain.has(enc, q.x, q.y, 'solid'))) return true;
    return enc.ids.some((o) => o !== self && chars[o] && chars[o].side === side && C.isActive(chars[o]) && enc.pos[o] && enc.pos[o].x === q.x && enc.pos[o].y === q.y);
  }

  // The foe who flanks `defender`, standing at `at`, against a blow from the square `from` (null: none). `skip`: ids that
  // don't count (the attacker; a mover not yet where it is going).
  function flankerAt(enc, chars, defender, at, from, skip) {
    for (const o of enc.ids) {
      const f = chars[o];
      if (!f || o === defender.id || (skip && skip.includes(o)) || f.side === defender.side || !enc.pos[o]) continue;
      const p = enc.pos[o];
      if ((p.x === from.x && p.y === from.y) || !opposite(at, from, p)) continue;
      if (!threatens(enc, chars, f, at) || covered(enc, chars, defender.side, at, p, defender.id)) continue;
      return o;
    }
    return null;
  }

  // Would `c` be flanked standing at `at` by the foes about it (any two that threaten the square from far sides)?
  function flankedAt(enc, chars, c, at) {
    const near = enc.ids.filter((o) => chars[o] && chars[o].side !== c.side && o !== c.id && threatens(enc, chars, chars[o], at) && !covered(enc, chars, c.side, at, enc.pos[o], c.id));
    for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) if (opposite(at, enc.pos[near[i]], enc.pos[near[j]])) return true;
    return false;
  }

  // What flanking takes off this defence against this attacker's blow, from where everyone stands (0: not flanked).
  function flanked(enc, defender, attacker, chars) {
    const K = CONFIG.flank;
    chars = chars || (rosters && enc ? rosters.get(enc) : null);
    if (!K || !K.penalty || !enc || !chars || !defender || !attacker || !enc.pos || !enc.pos[defender.id] || !enc.pos[attacker.id]) return 0;
    return flankerAt(enc, chars, defender, enc.pos[defender.id], enc.pos[attacker.id], [attacker.id]) ? K.penalty : 0;
  }

  function log(enc, text, cls) {
    enc.log.push({ tick: enc.now || 0, beat: enc.beat || 0, text, cls: cls || '' });
  }

  async function rollDie(roller, actorId, sides, label, detail) {
    const r = await roller({ actorId, sides, count: 1, label, detail });
    return Math.max(1, Math.min(sides, r[0]));
  }

  // ---- Auras -------------------------------------------------------------
  // Auras (trait aura: { radius, stamina, cond }): at the fight's start and each beat every foe within
  // the radius loses stamina and takes the condition until the next beat.
  async function auras(enc, chars, roller) {
    for (const id of enc.ids) {
      const c = chars[id];
      if (!c || !C.isActive(c) || !enc.pos[id]) continue;
      // A creature's own aura, and any its gear gives (a mail that breathes poison).
      for (const A of G.Effects.list(c, 'aura')) await aura(enc, chars, c, A, roller);
    }
  }

  async function aura(enc, chars, c, A, roller) {
    const id = c.id;
    const hit = enc.ids.filter((o) => chars[o] && chars[o].side !== c.side && C.isActive(chars[o]) && enc.pos[o] && dist(enc.pos[id], enc.pos[o]) <= A.radius);
    for (const o of hit) {
      const t = chars[o];
      if (A.stamina && !C.tireless(t)) { t.stamina = Math.max(0, t.stamina - A.stamina); C.updateCondition(t); }
      if (A.cond && G.Conditions) {
        // A resisted aura (a spectre's wail) is contested like a spell; otherwise it simply takes hold.
        if (A.resisted && G.Magic && t === chars[hit[0]]) log(enc, `${c.name}'s ${A.name || 'aura'} rises over ${hit.map((o) => chars[o].name).join(', ')}.`, 'hit');
        if (A.resisted && G.Magic) await G.Magic.afflict(enc, c, t, A.cond, { beats: A.beats || 1, mag: A.mag || 1 }, roller);
        else G.Conditions.add(t, A.cond, { beats: A.beats || 1, src: id });
      }
    }
    if (hit.length && !A.resisted) log(enc, `${c.name}'s ${A.name || 'aura'} falls on ${hit.map((o) => chars[o].name).join(', ')}${A.stamina ? ` (−${A.stamina} stamina` : ' ('}${A.cond ? `${A.stamina ? ', ' : ''}${CONFIG.conditions[A.cond].name.toLowerCase()}` : ''}).`, 'hit');
  }

  // ---- The clock (CONFIG.clock; OVERHAUL.md (git history) step F) ------------------------------------------------
  // Every fighter has a clock, in ticks: the tick at which it next chooses an action. Whoever's clock is lowest acts
  // next (ties: higher SPD, gear's `init`, then a d10 rolled once at the start). An action's ticks go on the actor's
  // clock; its lead (Character.leadOf) passes before it takes effect, and others act in between (enc.pending). A
  // reaction's ticks go on the reactor's clock, and a fighter more than `overreach` ticks ahead of now can't react.
  // Every `beat` ticks, the timeline (not any fighter) runs what happens "each beat" (beat()).
  //
  // enc: now (the tick), clock {id: tick}, tie {id: d10}, beat (beats passed), nextBeat (the tick of the next),
  //   pending [{ decl, at }] (committed actions and when they land), committed {id: decl}, waits {id: wait},
  //   actor (who chooses now, phase 'act').
  function K() {
    return CONFIG.clock;
  }

  // Fighters' places on the timeline, before anyone acts: 0, or a side caught off guard `surprise` ticks late.
  // io (optional): { roller, react, onBeat(enc, chars, when) } — the game's hook at the start and at each beat (groups
  // joining, the getting-away check; it may set enc.phase 'away' to stop the fight there).
  async function begin(enc, chars, roller, io) {
    io = Object.assign({ roller }, io || {});
    bind(enc, chars);
    enc.now = 0;
    enc.beat = 0;
    enc.nextBeat = K().beat;
    enc.clock = enc.clock || {};
    enc.tie = enc.tie || {};
    enc.pending = [];
    enc.committed = {};
    enc.waits = {};
    resetBeat(enc, chars);
    // Wards, boons and runes laid in advance by ritual take hold.
    if (G.Ritual) for (const line of G.Ritual.applyPrepared(enc, chars)) log(enc, line, 'pass');
    // Bound boons and wards (Bind Item) are on from the start.
    if (G.Magic && G.Magic.applyBound) for (const line of G.Magic.applyBound(enc, chars)) log(enc, line, 'pass');
    const sp = enc.surprise;
    for (const id of enc.ids) {
      if (!chars[id]) continue;
      enc.tie[id] = await rollDie(roller, id, K().die, 'Tie-break', `d${K().die}: who goes first when two clocks agree`);
      enc.clock[id] = sp && chars[id].side === sp.side ? (sp.ticks != null ? sp.ticks : K().surprise) : 0;
    }
    if (sp) log(enc, `${sp.side === 'party' ? 'The party is' : 'The enemy is'} caught off guard (+${sp.ticks != null ? sp.ticks : K().surprise} ticks).`, 'round');
    log(enc, 'The fight begins.', 'round');
    await auras(enc, chars, roller);
    enc.phase = 'acting';
    if (io.onBeat) await io.onBeat(enc, chars, 'start');
    if (enc.phase === 'acting') await advance(enc, chars, io);
    return enc;
  }

  // One who comes round, or back up, mid-fight takes up from now.
  function upAgain(enc, c) {
    if (enc.clock && enc.now != null) enc.clock[c.id] = Math.max(enc.clock[c.id] != null ? enc.clock[c.id] : enc.now, enc.now);
  }

  // Put a fighter who comes in mid-fight (a summons, a group joining) on the timeline, `delay` ticks from now.
  function enter(enc, id, delay) {
    enc.clock = enc.clock || {};
    enc.tie = enc.tie || {};
    enc.clock[id] = (enc.now || 0) + (delay == null ? K().beat / 2 : delay);
    if (enc.tie[id] == null) enc.tie[id] = 0;
  }

  // When this fighter is ready again: its clock, or now while it waits (a waiting fighter is idle, and can react).
  function readyAt(enc, id) {
    return enc.waits && enc.waits[id] ? enc.now : enc.clock[id] != null ? enc.clock[id] : enc.now;
  }

  // Ticks this fighter is ahead of now (what reacting would have to wait on).
  function ahead(enc, id) {
    return Math.max(0, readyAt(enc, id) - (enc.now || 0));
  }

  // Can this fighter react now? On its feet (or down to its knees: a prone fighter still guards), not too far ahead.
  function canReact(enc, chars, id) {
    const c = chars[id];
    return !!c && C.isActive(c) && ahead(enc, id) <= K().overreach;
  }

  // A reaction's ticks go on the reactor's clock; a wait is broken by it (the fighter answered, and goes on from now).
  function pushClock(enc, id, ticks) {
    if (enc.waits && enc.waits[id]) { delete enc.waits[id]; enc.clock[id] = enc.now; }
    enc.clock[id] = Math.max(enc.clock[id] != null ? enc.clock[id] : enc.now, enc.now) + (ticks || 0);
  }

  // Ask the reactor what they do: the host's react(req) (a player prompt, or the AI for
  // computer-run fighters), or the AI when the host gave none. Resolves to the chosen
  // option's type/key, or null for "no reaction".
  function react(enc, chars, req, io) {
    if (io && io.react) return Promise.resolve(io.react(req, enc, chars));
    return Promise.resolve(G.AI ? G.AI.react(enc, chars, req) : null);
  }

  // Defences this character could put up against an attack right now, with their cost and odds.
  // A hidden attack (Feint over Read Attack) offers every defence the defender could make in
  // general, with no odds: they choose blind, and a defence that can't meet the blow is wasted.
  function defenseOptions(enc, chars, t, a, d) {
    bind(enc, chars);
    if (!C.isActive(t) || GRAPPLE_STEPS.includes(d.type) || !canReact(enc, chars, t.id)) return { hidden: false, options: [] };
    const hidden = describeBare(enc, chars, d, t.id).hidden;
    const free = C.rank(t, 'untouchable') && enc.dodged && enc.dodged[t.id];
    const motion = d.type === 'strike' ? d.option.motion : 'maneuver';
    const options = [];
    for (const kind of DEFENSE_TYPES) {
      if (kind === 'offParry' && !C.offhandWeapon(t)) continue;
      if (conditionForbids(enc, chars, t, { type: kind, target: a.id })) continue;
      if (defenseUnavailable(t, kind, hidden ? null : d, chars, enc)) continue;
      let { ticks, stamina } = C.actionCost(t, kind);
      if (kind === 'dodge' && free) { ticks = 0; stamina = 0; }
      const spent = isSpent(t, stamina);
      options.push(Object.assign({ type: kind, name: ACTIONS[kind].name, ticks, stamina, odds: hidden ? null : defenseOdds(t, kind, motion, a, d.option, spent ? -CONFIG.stamina.spent.defense : 0, enc) }, spent ? { spent } : {}));
    }
    return { hidden, options };
  }

  // The defender's reaction to an attack about to land: puts its ticks on their clock and returns the defence, or null.
  async function askDefense(enc, chars, t, a, d, io) {
    const { hidden, options } = defenseOptions(enc, chars, t, a, d);
    if (!options.length) return null;
    const pick = await react(enc, chars, { kind: 'defend', actor: t.id, attacker: a.id, decl: d, hidden, options, ahead: ahead(enc, t.id) }, io);
    const o = options.find((x) => x.type === pick);
    if (!o) return null;
    pushClock(enc, t.id, o.ticks);
    if (o.type === 'dodge' && C.rank(t, 'untouchable')) (enc.dodged || (enc.dodged = {}))[t.id] = true;
    enc.decls.push({ actor: t.id, type: o.type, against: a.id, reaction: true, ticks: o.ticks, stamina: o.stamina, n: ++enc.seq, tick: enc.now, beat: enc.beat, done: true });
    return o;
  }

  // Cover (CONFIG.defense.cover): allies with a ready shield within reach of the target who could block this blow for
  // them now, each with the block's cost and odds (none when the blow can't be read).
  function coverOptions(enc, chars, t, a, d) {
    const KC = CONFIG.defense.cover;
    if (!KC || d.type !== 'strike' || GRAPPLE_STEPS.includes(d.type)) return [];
    const out = [];
    for (const id of byClock(enc, chars, enc.ids)) {
      const b = chars[id];
      if (!b || id === t.id || id === a.id || b.side !== t.side || !C.isActive(b) || !canReact(enc, chars, id)) continue;
      // Shield Wall: a square farther, and no harder than a block of your own.
      const wall = C.rank(b, 'shield_wall') > 0;
      if (dist(enc.pos[id], enc.pos[t.id]) > KC.reach + (wall ? 1 : 0) || isGrappled(b)) continue;
      if (defenseUnavailable(b, 'block', d, chars, enc) || conditionForbids(enc, chars, b, { type: 'block', target: a.id })) continue;
      const { ticks, stamina } = C.actionCost(b, 'block');
      const hidden = describeBare(enc, chars, d, id).hidden;
      const penalty = wall ? 0 : KC.penalty;
      const spent = isSpent(b, stamina);
      out.push(Object.assign({ actor: id, type: 'cover', name: 'Cover', ticks, stamina, penalty, odds: hidden ? null : defenseOdds(b, 'block', d.option.motion, a, d.option, -penalty - (spent ? CONFIG.stamina.spent.defense : 0), enc), hidden }, spent ? { spent } : {}));
    }
    return out;
  }

  // A blow nobody defended: the first shield-bearer beside the target who takes the offer covers. Returns the bearer
  // and the offer, or null.
  async function askCover(enc, chars, t, a, d, io) {
    for (const o of coverOptions(enc, chars, t, a, d)) {
      const pick = await react(enc, chars, { kind: 'cover', actor: o.actor, attacker: a.id, target: t.id, decl: d, hidden: o.hidden, options: [o], ahead: ahead(enc, o.actor) }, io);
      if (pick !== 'cover') continue;
      pushClock(enc, o.actor, o.ticks);
      enc.decls.push({ actor: o.actor, type: 'block', cover: t.id, against: a.id, reaction: true, ticks: o.ticks, stamina: o.stamina, n: ++enc.seq, tick: enc.now, beat: enc.beat, done: true });
      return { bearer: chars[o.actor], o };
    }
    return null;
  }

  // Melee blows this fighter could aim at a square right now (an opportunity strike): on its feet, free, not committed
  // to an action of its own, and not too far ahead to react.
  function opportunityOptions(enc, chars, f, from) {
    if (!C.isActive(f) || f.status.prone || isGrappled(f) || C.inClinch(f)) return [];
    if (enc.committed && enc.committed[f.id]) return [];
    if (enc.clock && !canReact(enc, chars || rosters.get(enc) || { [f.id]: f }, f.id)) return [];
    const dd = dist(from, enc.pos[f.id]);
    // Snap Shot: a bow may loose too.
    const snap = C.rank(f, 'snap_shot') > 0;
    return C.attackOptions(f).filter((o) => (snap && o.ranged && !o.spell ? true : !o.ranged && !o.spell && !o.exposes) && C.inRange(o, dd) && !attackUnavailable(enc, f, o));
  }

  // Ready (data ACTIONS.ready): the blow a waiting fighter has set, if it can be struck at a body at `at` now.
  function readyOption(enc, chars, f, at) {
    const w = enc.waits && enc.waits[f.id];
    if (!w || !w.ready || !C.isActive(f) || f.status.prone || isGrappled(f) || C.inClinch(f)) return null;
    if (enc.committed && enc.committed[f.id]) return null;
    const dd = dist(at, enc.pos[f.id]);
    return C.attackOptions(f).find((o) => C.optionKey(o) === w.ready && C.inRange(o, dd) && !attackUnavailable(enc, f, o)) || null;
  }

  // A mover's step from `from` to `to` past foes' reach (CONFIG.opportunityStrikes, the user's ruling,
  // 2026-11-02): coming up to the edge of a foe's reach is free; a foe strikes at a mover who steps from within
  // its reach to closer still, leaves it, or takes a second step within it that brings them no closer. Each foe
  // strikes once per move, the blow's ticks on its own clock, with the mover still at `from`: a hit stops them there.
  // Returns true if a blow lands and stops the move.
  async function opportunities(enc, chars, m, from, to, state, io) {
    const foes = byClock(enc, chars, enc.ids).filter((f) => f !== m.id && chars[f] && chars[f].side !== m.side && !state.provoked[f]);
    for (const f of foes) {
      const reactor = chars[f];
      if (conditionForbids(enc, chars, reactor, { type: 'strike', target: m.id })) continue;
      const inFrom = opportunityOptions(enc, chars, reactor, from).length > 0;
      const inTo = opportunityOptions(enc, chars, reactor, to).length > 0;
      // Ready: the set blow meets the first foe to step into its reach (a hit holds them off where they were).
      const readied = readyOption(enc, chars, reactor, to);
      if (!inFrom && !readied) continue;
      // The blow meets them where they are struck: stepping in (Ready), at the square they step to.
      const at = inFrom ? from : to;
      let why = '';
      if (!inFrom) why = 'enters';
      else if (!inTo) why = 'leaves';
      else if (dist(to, enc.pos[f]) < dist(from, enc.pos[f])) why = 'closes';
      else {
        state.within[f] = (state.within[f] || 0) + 1;
        if (state.within[f] >= 2) why = 'moves';
      }
      if (!why) continue;
      // Slip Through: only closing in draws a blow. Counter Step: the step after a good dodge draws none.
      if (C.rank(m, 'slip_through') && why !== 'closes') continue;
      if (state.free) continue;
      if (C.rank(m, 'shadow_step') && G.Effects.has(m, 'unseen')) continue;
      const options = opportunityOptions(enc, chars, reactor, at);
      state.provoked[f] = true;
      let opt = readied || readyOption(enc, chars, reactor, at);
      if (!opt) {
        const pick = await react(enc, chars, { kind: 'opportunity', actor: f, target: m.id, options, ahead: ahead(enc, f), why }, io);
        opt = options.find((o) => o === pick || C.optionKey(o) === pick || (pick && C.optionKey(o) === C.optionKey(pick)));
      }
      if (!opt) continue;
      pushClock(enc, f, opt.ticks);
      const before = { stamina: m.stamina, load: C.woundLoad(m), active: C.isActive(m) };
      log(enc, `${reactor.name} strikes at ${m.name} as they ${why === 'enters' ? 'come in' : why === 'closes' ? 'close in' : why === 'leaves' ? 'go' : 'move'}.`, 'pass');
      const sd = { actor: f, type: 'strike', option: opt, target: m.id, ticks: opt.ticks, stamina: opt.stamina, n: ++enc.seq, opportunity: true, reaction: true, tick: enc.now, beat: enc.beat };
      enc.decls.push(sd);
      await resolveAction(enc, chars, sd, io, Object.assign({}, enc.pos, { [m.id]: at }));
      sd.done = true;
      const hit = m.stamina < before.stamina || C.woundLoad(m) > before.load || !C.isActive(m);
      if (hit) {
        if (C.isActive(m)) log(enc, `${reactor.name}'s blow stops ${m.name} where they stand.`, 'hit');
        return true;
      }
    }
    return false;
  }

  // Shoving reaches range 1; a long weapon (reaching 3 or more) fends off at range 2 (haft, crossguard, point).
  function shoveReach(c) {
    const w = C.wieldedWeapon(c);
    const f = CONFIG.shove.fendReach;
    return f && w && !WEAPONS[w.type].ranged && Items.longestReach(WEAPONS[w.type]) >= 3 ? Math.max(CONFIG.range.maneuverMax, f) : CONFIG.range.maneuverMax;
  }

  // Who acts first of these at the same tick: the earlier clock, a wait just released first and one still waiting last, higher SPD, gear's init,
  // the tie-break die, the order of the fight.
  function order(enc, chars, a, b) {
    const ca = enc.clock[a] != null ? enc.clock[a] : enc.now, cb = enc.clock[b] != null ? enc.clock[b] : enc.now;
    if (ca !== cb) return ca - cb;
    // Still waiting: after the others at its tick. Just released by what it waited for: before them (just after it).
    const rank = (x) => (enc.waits && enc.waits[x] ? 1 : enc.released && enc.released[x] ? -1 : 0);
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    const s = C.combatAttr(chars[b], 'SPD') - C.combatAttr(chars[a], 'SPD');
    if (s) return s;
    const g = G.Effects.sum(chars[b], 'init') - G.Effects.sum(chars[a], 'init');
    if (g) return g;
    const t = (enc.tie[b] || 0) - (enc.tie[a] || 0);
    if (t) return t;
    return enc.ids.indexOf(a) - enc.ids.indexOf(b);
  }
  function byClock(enc, chars, ids) {
    return ids.filter((x) => chars[x] && enc.clock && enc.clock[x] != null).sort((a, b) => order(enc, chars, a, b)).concat(ids.filter((x) => chars[x] && !(enc.clock && enc.clock[x] != null)));
  }

  // Who chooses an action next, and when: the lowest clock among the fighters on their feet who aren't committed.
  // A wait for the next thing to happen holds until something does (release), or the next beat.
  function nextChooser(enc, chars) {
    let best = null;
    for (const id of enc.ids) {
      const c = chars[id];
      if (!c || !C.isActive(c) || enc.clock[id] == null || (enc.committed && enc.committed[id])) continue;
      const w = enc.waits[id];
      const t = w ? waitEnd(enc, chars, id, w) : enc.clock[id];
      if (!best || t < best.t || (t === best.t && order(enc, chars, id, best.id) < 0)) best = { id, t };
    }
    return best;
  }
  // When a wait ends if nothing releases it first: n ticks waited out; for the next thing, the next beat; for a named
  // fighter, when that fighter is next ready (it acts first: order()).
  function waitEnd(enc, chars, id, w) {
    if (w.until != null) return w.until;
    if (w.for && chars[w.for] && C.isActive(chars[w.for]) && enc.clock[w.for] != null) return Math.max(enc.now + 1, enc.clock[w.for]);
    return enc.nextBeat;
  }
  // Something happened (another's action, a blow landing, a beat): waits for the next thing end now, and a wait for a
  // named fighter ends when that fighter has acted (or fallen).
  function release(enc, chars, who) {
    for (const [id, w] of Object.entries(enc.waits)) {
      if (id === who) continue;
      const named = w.for && (w.for === who || !chars[w.for] || !C.isActive(chars[w.for]));
      if (w.next || named) {
        delete enc.waits[id];
        enc.clock[id] = enc.now;
        (enc.released || (enc.released = {}))[id] = true;
      }
    }
  }

  function currentActor(enc) {
    return enc.phase === 'act' ? enc.actor : null;
  }

  // On to whatever happens next on the timeline: a committed action landing, a beat, or a fighter choosing (phase
  // 'act', enc.actor). At one tick: landings first, then the beat, then choices.
  async function advance(enc, chars, io) {
    for (let guard = 0; guard < 10000; guard++) {
      if (enc.phase === 'over' || enc.phase === 'away') return;
      if (endIfDecided(enc, chars)) { await settleFallen(enc, chars, io && io.roller); return; }
      const who = nextChooser(enc, chars);
      const land = enc.pending.reduce((m, p) => (!m || p.at < m.at ? p : m), null);
      const tc = who ? Math.max(enc.now, who.t) : Infinity;
      const tl = land ? Math.max(enc.now, land.at) : Infinity;
      const tb = enc.nextBeat;
      if (tl <= tb && tl <= tc) {
        enc.now = tl;
        await landAction(enc, chars, land, io);
        continue;
      }
      if (tb <= tc) {
        enc.now = tb;
        await beat(enc, chars, io);
        continue;
      }
      enc.now = tc;
      if (enc.waits[who.id]) { delete enc.waits[who.id]; enc.clock[who.id] = tc; }
      enc.actor = who.id;
      enc.phase = 'act';
      return;
    }
    throw new Error('Combat.advance: the timeline did not move');
  }

  // A side with no one on its feet: the fight is over.
  function endIfDecided(enc, chars) {
    if (enc.phase === 'over') return false;
    const sides = {};
    for (const id of enc.ids) if (chars[id] && C.isActive(chars[id])) sides[chars[id].side] = true;
    const left = Object.keys(sides);
    if (left.length > 1) return false;
    enc.phase = 'over';
    enc.actor = null;
    enc.winner = left[0] || null;
    log(enc, left.length ? `The ${left[0] === 'party' ? 'party' : 'enemy'} side wins.` : 'No one remains standing.', 'round');
    return true;
  }

  // A committed action's lead is up: it takes effect, if the fighter is still able.
  async function landAction(enc, chars, p, io) {
    enc.pending = enc.pending.filter((x) => x !== p);
    const d = p.decl;
    if (enc.committed[d.actor] === d) delete enc.committed[d.actor];
    const a = chars[d.actor];
    if (!a || !C.isActive(a) || d.spoiled) { d.done = true; return; }
    enc.phase = 'acting';
    await perform(enc, chars, d, io);
    afterAction(enc, chars);
    release(enc, chars, d.actor);
  }

  // Bookkeeping after anything that might have put someone down: grapples settle, deaths are stamped, the down lose
  // what they were committed to.
  function afterAction(enc, chars) {
    settleGrapples(enc, chars);
    markDeaths(enc, chars);
    for (const id of enc.ids) if (chars[id] && !C.isActive(chars[id])) spoil(enc, chars[id], null);
  }

  // A committed action is lost: knocked down, grappled, disarmed or put down before it lands (why: a few words, or
  // null to say nothing).
  function spoil(enc, c, why) {
    const d = enc.committed && enc.committed[c.id];
    if (!d) return false;
    d.spoiled = true;
    delete enc.committed[c.id];
    enc.pending = enc.pending.filter((p) => p.decl !== d);
    if (why) log(enc, `${c.name}'s ${describeAction(d)} fails (${why}).`, 'fizzle');
    return true;
  }

  // A short name for an action ("power swing", "longbow shot", "bandage").
  function describeAction(d) {
    if (d.type === 'strike') return d.option.label.toLowerCase();
    if (d.type === 'cast') return d.option.label;
    return (ACTIONS[d.type] ? ACTIONS[d.type].name : d.type).toLowerCase();
  }

  // ---- The beat ---------------------------------------------------------------------------------
  // What happens "each beat", kept by the timeline: Delayed spells break, terrain harms, conjured things fade, the
  // body bleeds and breathes (beatBody), conditions count down, a collapse runs its course, holds cost, webs loosen,
  // traps reset, auras fall, groups join and the getting-away check (enc.onBeat, the game's). Then the beat's flags
  // reset (struck this beat, burned, Living Fortress, Untouchable, a fear's step).
  async function beat(enc, chars, io) {
    const roller = io && io.roller;
    enc.beat += 1;
    enc.nextBeat += K().beat;
    enc.phase = 'acting';
    if (G.Magic && enc.delayed && enc.delayed.length) await G.Magic.breakDelayed(enc, chars, roller);
    if (G.Terrain && enc.tiles) await G.Terrain.beat(enc, chars, roller, (t) => log(enc, t, 'hit'));
    if (G.Magic && G.Magic.beat) for (const line of G.Magic.beat(enc, chars)) log(enc, line, 'pass');
    beatBodies(enc, chars);
    afterAction(enc, chars);
    resetBeat(enc, chars);
    if (!endIfDecided(enc, chars)) {
      await auras(enc, chars, roller);
      if (io && io.onBeat) await io.onBeat(enc, chars, 'beat');
    }
    release(enc, chars, null);
  }

  // The flags that last a beat: who was struck (regeneration), who burned (regrowth), Living Fortress, Untouchable's
  // free dodge, a fear's owed step; and stamina at the beat's start (weariness by effort).
  function resetBeat(enc, chars) {
    enc.struck = {};
    enc.burned = {};
    enc.fortressUsed = {};
    enc.dodged = {};
    enc.fled = {};
    enc.staminaAtBeat = {};
    for (const id of enc.ids) if (chars[id]) enc.staminaAtBeat[id] = chars[id].stamina;
  }

  // Wait (an action): to just after a named fighter's next action (`for`), by a number of ticks (`ticks`), or, with
  // neither, until the next thing happens (another's action, a blow landing, a beat). A waiting fighter can react;
  // a reaction ends the wait.
  function waitFor(enc, chars, d) {
    const id = d.actor;
    const w = {};
    if (d.ready) { w.ready = d.ready; w.until = Math.max(enc.now + 1, enc.nextBeat); }
    else if (d.ticks != null) w.until = enc.now + Math.max(1, Math.round(d.ticks));
    else if (d.for && chars[d.for] && C.isActive(chars[d.for])) w.for = d.for;
    else w.next = true;
    w.from = enc.now;
    w.why = d.why || (d.ready ? 'ready' : d.idle ? 'idle' : 'wait');
    enc.waits[id] = w;
    enc.clock[id] = waitEnd(enc, chars, id, w);
    if (enc.clock[id] <= enc.now) enc.clock[id] = enc.now + 1;
    if (w.until == null && w.next) enc.clock[id] = Math.max(enc.clock[id], enc.now + 1);
    if (w.until != null && w.until <= enc.now) w.until = enc.now + 1;
    enc.decls.push({ actor: id, type: d.ready ? 'ready' : 'wait', ready: w.ready || null, why: w.why, n: ++enc.seq, tick: enc.now, beat: enc.beat, done: true, wait: w, idle: !!d.idle, for: w.for || null, ticks: w.until != null ? w.until - enc.now : null });
  }

  // One entry point for a decision. An action that can't be taken returns the reason and the fighter waits for the
  // next thing to happen instead (so a confused AI can't loop).
  async function submit(enc, chars, d, io) {
    if (enc.phase !== 'act' || currentActor(enc) !== d.actor) return 'Not now';
    // Afraid: a fighter can't wait before the step away it owes, while one can be taken.
    if ((d.type === 'wait' || d.type === 'concede') && mustFlee(enc, chars, chars[d.actor])) return `Afraid: first step away from ${fearSource(enc, chars, chars[d.actor]).name}`;
    if (d.type === 'ready') {
      const c = chars[d.actor];
      const key = d.option ? (typeof d.option === 'string' ? d.option : C.optionKey(d.option)) : null;
      const o = key && C.attackOptions(c).find((x) => C.optionKey(x) === key && !x.ranged && !x.spell);
      if (!o) return 'No such blow to ready';
      if (mustFlee(enc, chars, c)) return `Afraid: first step away from ${fearSource(enc, chars, c).name}`;
      waitFor(enc, chars, { actor: d.actor, ready: key });
      enc.released && delete enc.released[d.actor];
      enc.phase = 'acting';
      await advance(enc, chars, io);
      return null;
    }
    if (d.type === 'wait' || d.type === 'concede') {
      waitFor(enc, chars, d);
      enc.released && delete enc.released[d.actor];
      enc.phase = 'acting';
      await advance(enc, chars, io);
      return null;
    }
    const err = await act(enc, chars, d, io);
    if (err) {
      waitFor(enc, chars, { actor: d.actor, idle: true });
      enc.phase = 'acting';
      await advance(enc, chars, io);
    }
    return err;
  }

  // Everyone's positions are where they stand: actions resolve as they are taken.
  function projectedPos(enc, id) {
    return enc.pos[id];
  }

  function isGrappled(c) {
    return C.isHeld(c);
  }

  // Put a weapon in hand. Whatever was in hand is dropped, unless it is very light (a dagger
  // is sheathed instead).
  function takeInHand(c, wid) {
    const held = C.wieldedWeapon(c);
    let dropped = null;
    if (held && held.id !== wid && Items.weaponStats(held).weight !== 'very light') {
      c.status.dropped.push(held.id);
      dropped = held;
    }
    c.status.dropped = c.status.dropped.filter((x) => x !== wid);
    c.wield = wid;
    return dropped;
  }

  function dropHeld(c) {
    const held = C.wieldedWeapon(c);
    if (!held) return null;
    c.status.dropped.push(held.id);
    c.wield = null;
    return held;
  }

  // Which weapon a pick-up takes: the main weapon if it is on the ground, else the last dropped.
  function pickUpTarget(c) {
    const g = c.status.dropped;
    if (!g.length) return null;
    const primary = primaryWeaponId(c);
    return g.includes(primary) ? primary : g[g.length - 1];
  }

  // Everything the current actor may declare now, for the UI — with what conditions forbid
  // (calmed, mesmerized, in a frenzy, afraid, blinded) marked unavailable.
  function legalActions(enc, chars, id) {
    bind(enc, chars);
    const out = legalActionsRaw(enc, chars, id);
    const c = chars[id];
    // R2: what this fighter can't pay the stamina for is taken spent (weaker), not refused.
    for (const o of out.attacks.concat(out.maneuvers, out.other, out.spells || [], out.move ? [out.move] : [])) if (isSpent(c, o.stamina)) o.spent = true;
    if (!G.Conditions) return out;
    // A foe beyond arm's reach who is unseen can't be aimed at.
    const hide = (t) => { if (t.inReach && unseenBy(enc, chars, chars[t.id], c)) { t.inReach = false; t.unseen = true; } };
    for (const o of out.attacks.concat(out.maneuvers, out.spells || [])) for (const t of o.targets || []) hide(t);
    if (!G.Conditions.list(c).length) return out;
    const no = (decl) => conditionForbids(enc, chars, c, decl);
    const mark = (o, decl) => { const f = no(decl); if (f) { o.affordable = false; o.why = f; } return !f; };
    for (const o of out.attacks) if (mark(o, { type: 'strike' })) for (const t of o.targets) if (no({ type: 'strike', target: t.id })) t.inReach = false;
    for (const m of out.maneuvers) if (mark(m, { type: m.type })) for (const t of m.targets) if (no({ type: m.type, target: t.id })) t.inReach = false;
    for (const o of out.spells || []) if (mark(o, { type: 'cast', option: o })) for (const t of o.targets || []) if (no({ type: 'cast', option: o, target: t.id })) t.inReach = false;
    if (G.Effects.has(c, 'noAct')) { out.move = null; for (const o of out.other) o.affordable = false; }
    return out;
  }

  function legalActionsRaw(enc, chars, id) {
    const c = chars[id];
    // There is no budget: any action can be taken; its ticks go on the clock. `affordable` says only that nothing else
    // (a reason, a missing target) stands in the way.
    const can = () => true;
    const me = enc.pos[id];
    const others = enc.ids.filter((o) => o !== id && !chars[o].status.dead);
    // Defences are not taken on your turn any more: they are reactions, asked for when a blow comes.
    const out = { now: enc.now, clock: enc.clock ? enc.clock[id] : 0, attacks: [], defenses: [], maneuvers: [], other: [], move: null };

    const planned = C.attackOptions(c);
    for (const opt of planned) {
      const why = attackUnavailable(enc, c, opt);
      out.attacks.push(Object.assign({}, opt, {
        affordable: !why,
        why,
        targets: others.map((o) => {
          const op = enc.pos[o];
          const dd = dist(me, op);
          const line = G.Terrain && enc.tiles && dd >= 2 ? G.Terrain.lineCheck(enc, me, op, opt.ranged || opt.spell ? 'missile' : 'melee') : null;
          return { id: o, inReach: C.inRange(opt, dd) && !(line && line.blocked), tooClose: dd < (opt.minRange || 1), distance: dd, blockedBy: line && line.blocked ? line.by : null };
        }),
      }));
    }

    // Spells cast at a square, a foe or an ally (bolts are among the attacks above).
    out.spells = [];
    if (G.Magic && !C.isPinned(c)) {
      for (const opt of G.Magic.spellOptions(c)) {
        if (opt.kind !== 'cast') continue;
        if (!opt.power && !opt.held && !C.castingHands(c)) continue; // spells need a free hand; an item's power or a talisman doesn't
        if (isGrappled(c) && opt.spell.shape !== 'blink' && !C.rank(c, 'steady_mind')) continue; // held: only a blink gets you out (or Steady Mind)
        const why = spellShort(c, opt);
        const targets = opt.target === 'square' ? null : enc.ids.filter((o) => {
          const t = chars[o];
          if (!t) return false;
          // The newly dead can be called back (Raise + Life, a given Move + Life: CONFIG.magic.revive).
          if (t.status.dead) return opt.target === 'ally' && t.side === c.side && G.Magic.callsBack(opt.spell) && G.Magic.revivable(enc, t);
          // Raise + Life is for the dead alone.
          if (opt.spell.shape === 'revive') return false;
          // Transfer gives to someone else, never back to the caster.
          if (opt.spell.shape === 'give' && t === c) return false;
          // A heal or a cleansing ward reaches a friend turned by a mind spell, too (to free them).
          if (opt.target === 'ally') return t.side === c.side || ((opt.spell.shape === 'restore' || opt.spell.shape === 'ward') && t.charmed && t.charmed.side === c.side);
          if (opt.target === 'any') return C.isActive(t);
          return t.side !== c.side && C.isActive(t);
        }).map((o) => {
          const op = enc.pos[o];
          const dd = dist(me, op);
          const line = G.Terrain && enc.tiles && dd >= 2 ? G.Terrain.lineCheck(enc, me, op, 'missile') : null;
          const named = !opt.spell.named || G.Magic.knowsName(c, chars[o]);
          const fits = !opt.spell.only || G.Magic.fits(chars[o], opt.spell.only);
          return { id: o, distance: dd, inReach: named && fits && dd <= opt.maxRange && dd >= (opt.target === 'ally' || opt.target === 'any' ? 0 : opt.minRange) && !(line && line.blocked) };
        });
        out.spells.push(Object.assign({}, opt, { affordable: !why, why, targets }));
      }
    }

    const reach = CONFIG.range.maneuverMax;
    const grappled = isGrappled(c);
    const link = linkOf(c);
    out.grapple = link;
    const pushManeuver = (kind, targets) => {
      const cost = C.actionCost(c, kind);
      // Nothing to grab, trip or shove on the incorporeal (bait and reading still work).
      if (kind !== 'bait' && kind !== 'readIntent') for (const t of targets) if (chars[t.id] && G.Effects.has(chars[t.id], 'incorporeal')) t.inReach = false;
      out.maneuvers.push({ type: kind, ticks: cost.ticks, lead: cost.lead, stamina: cost.stamina, affordable: targets.some((t) => t.inReach), targets });
    };
    const near = (o) => ({ id: o, inReach: dist(me, enc.pos[o]) <= reach, distance: dist(me, enc.pos[o]), range: reach });
    // Trips, disarms and shoves: free, or a trip or disarm from a clinch.
    if (!c.status.prone && !grappled && !C.holding(c)) {
      for (const kind of ['shove', 'trip', 'disarm']) {
        if (kind === 'shove' && link) continue;
        let r = reach;
        if (kind === 'trip' && hookWeapon(c)) r = Math.max(r, Items.longestReach(WEAPONS[C.wieldedWeapon(c).type]));
        if (kind === 'shove') r = shoveReach(c);
        pushManeuver(kind, others.filter((o) => !chars[o].status.unconscious).map((o) => ({ id: o, inReach: dist(me, enc.pos[o]) <= r, distance: dist(me, enc.pos[o]), range: r })));
      }
    }
    // The grappling ladder.
    if (!link) {
      if (!c.status.prone) pushManeuver('clinch', others.filter((o) => C.isActive(chars[o]) && !linkOf(chars[o])).map(near));
    } else if (link.level === 'clinch') {
      pushManeuver('grapple', [near(link.partner)]);
      if (C.rank(c, 'takedown')) pushManeuver('throw', [near(link.partner)]);
      pushManeuver('break', [near(link.partner)]);
    } else if (link.role === 'holder') {
      if (link.level === 'hold') pushManeuver('pin', [near(link.partner)]);
      pushManeuver('throw', [near(link.partner)]);
    } else {
      pushManeuver('break', [near(link.partner)]);
    }
    // Bait (CHA vs WIS) and Read intent (WIS vs CHA): any foe in sight within range.
    if (CONFIG.social) {
      for (const kind of ['bait', 'readIntent']) {
        const r = CONFIG.social[kind].range;
        pushManeuver(kind, others.filter((o) => chars[o].side !== c.side && C.isActive(chars[o])).map((o) => {
          const op = enc.pos[o];
          const dd = dist(me, op);
          const sight = !(G.Terrain && enc.tiles && dd >= 2 && G.Terrain.lineCheck(enc, me, op, 'sight').blocked);
          return { id: o, inReach: dd <= r && sight, distance: dd };
        }));
      }
    }
    // Feat actions at foes: Demoralize (within 3), Name the Weakness (a creature within 6 in sight).
    const sightTo = (o, r) => {
      const dd = dist(me, enc.pos[o]);
      return dd <= r && !(G.Terrain && enc.tiles && dd >= 2 && G.Terrain.lineCheck(enc, me, enc.pos[o], 'sight').blocked);
    };
    const foesUp = others.filter((o) => chars[o].side !== c.side && C.isActive(chars[o]));
    if (C.rank(c, 'demoralize')) pushManeuver('demoralize', foesUp.map((o) => ({ id: o, inReach: sightTo(o, 3), distance: dist(me, enc.pos[o]) })));
    if (C.rank(c, 'name_weakness')) pushManeuver('nameWeakness', foesUp.map((o) => ({ id: o, inReach: !!chars[o].monster && sightTo(o, 6), distance: dist(me, enc.pos[o]) })));
    if (C.isPinned(c)) {
      // Pinned: only trying to break free.
      out.maneuvers = out.maneuvers.filter((m) => m.type === 'break');
      return out;
    }

    // Moving: not while prone, held or clinched. A holder drags the held fighter one square.
    if (!c.status.prone && !grappled && !C.inClinch(c) && (!G.Conditions || G.Conditions.canMove(c))) {
      const cost1 = C.actionCost(c, 'move');
      const drag = !!C.holding(c);
      out.move = {
        pace: C.pace(c), stamina: cost1.stamina, from: enc.pos[id],
        maxSquares: drag ? 1 : Math.max(1, C.squaresIn(c, CONFIG.clock.moveMax)),
        drag,
      };
    }

    const addOther = (type, extra) => {
      const cost = C.actionCost(c, type);
      out.other.push(Object.assign({ type, name: ACTIONS[type].name, ticks: cost.ticks, lead: cost.lead, stamina: cost.stamina, affordable: true }, extra || {}));
    };
    // Once a beat (Rally).
    const thisBeat = (type) => enc.decls.some((d) => d.actor === id && d.type === type && d.beat === enc.beat);
    if (c.status.prone && !C.cannotStand(c)) addOther('standUp'); // a leg wound at its `fell` keeps them down
    const hands = { wield: C.wieldedWeapon(c) ? c.wield : null, dropped: c.status.dropped.slice() };
    const sidearm = c.weapons.find((w) => w.id === c.sidearm);
    const primary = primaryWeaponId(c);
    const heldW = hands.wield ? c.weapons.find((w) => w.id === hands.wield) : null;
    const dropNote = heldW && Items.weaponStats(heldW).weight !== 'very light' ? { note: `drops ${Items.itemName(heldW)}` } : {};
    if (sidearm && hands.wield !== c.sidearm && !hands.dropped.includes(c.sidearm)) addOther('drawSidearm', dropNote);
    if (primary && hands.wield !== primary && !hands.dropped.includes(primary)) addOther('readyPrimary', dropNote);
    if (hands.dropped.length) addOther('pickUp', dropNote);
    if (hands.wield) addOther('dropWeapon', { note: Items.itemName(heldW) });
    if (C.holding(c)) addOther('release');
    if (c.status.webbed) addOther('tearFree', { note: `${c.status.webbed} layer${c.status.webbed > 1 ? 's' : ''}` });
    else if (G.Conditions && !G.Conditions.canMove(c)) addOther('tearFree', { name: 'Break free', note: 'rooted' });
    // Feat actions for yourself and your side (feats.yaml).
    const friends = enc.ids.filter((o) => o !== id && chars[o] && chars[o].side === c.side && !chars[o].status.dead && enc.pos[o]);
    if (C.rank(c, 'vanish') && !grappled && !others.some((o) => chars[o].side !== c.side && C.isActive(chars[o]) && dist(me, enc.pos[o]) <= 1)) addOther('vanish');
    if (C.rank(c, 'feign_death') && !G.Effects.has(c, 'feign')) addOther('feign');
    if (C.rank(c, 'rally') && !thisBeat('rally')) addOther('rally');
    if (C.rank(c, 'command')) {
      const t = friends.filter((o) => C.isActive(chars[o]) && dist(me, enc.pos[o]) <= 4);
      if (t.length) addOther('command', { targets: t.map((o) => ({ id: o, inReach: true })) });
    }
    if (C.rank(c, 'to_your_feet')) {
      const t = friends.filter((o) => C.collapsed(chars[o]) && !(enc.roused || {})[o] && dist(me, enc.pos[o]) <= 1);
      if (t.length) addOther('rouse', { targets: t.map((o) => ({ id: o, inReach: true })) });
    }
    // A bandage binds every bleeding wound, and Medicine may mend one wound a step (each wound once).
    if (c.inventory.bandages > 0) {
      const patients = enc.ids.filter((o) => C.wounds(chars[o]).some((w) => w.bleed > 0 || !w.tended) && !chars[o].status.dead && (o === id || dist(me, enc.pos[o]) <= 1));
      if (patients.length) addOther('bandage', { targets: patients.map((o) => ({ id: o, inReach: true })) });
    }
    // A potion in hand (dealt from the pack at the fight's start): drunk, or poured into a friend beside; one entry a
    // kind, aimed at whoever it would help.
    for (const [gid, n] of Object.entries(c.inventory.potions || {})) {
      const g = goodDef(gid);
      if (!(n > 0) || !g) continue;
      const patients = enc.ids.filter((o) => !chars[o].status.dead && chars[o].side === c.side && (o === id || dist(me, enc.pos[o]) <= 1) && C.potionUse(chars[o], g.use).ok);
      if (patients.length) addOther('drink', { option: { label: gid, good: gid }, note: `${g.name}, ${n}`, targets: patients.map((o) => ({ id: o, inReach: true })) });
    }
    // Cauterize (Fire): no bandage needed; the burn is a small wound of its own at the torso.
    if (C.rank(c, 'cauterize') && G.Magic && G.Magic.elemsKnown(c).includes('fire')) {
      const patients = enc.ids.filter((o) => C.bleeding(chars[o]) > 0 && !chars[o].status.dead && (o === id || dist(me, enc.pos[o]) <= 1));
      if (patients.length) addOther('cauterize', { note: 'a burn', targets: patients.map((o) => ({ id: o, inReach: true })) });
    }
    // Ready: a melee blow set to meet the first foe who steps into its reach (till the next beat). Not prone or held.
    if (!c.status.prone && !grappled && !C.inClinch(c)) {
      for (const o of out.attacks) if (!o.ranged && !o.spell && !o.unarmed && !o.flurry && !o.whirlwind) addOther('ready', { option: o, note: o.label });
    }
    // Waiting (an action): until the next thing happens, until a named fighter has acted, or by a number of ticks.
    out.wait = { for: enc.ids.filter((o) => o !== id && chars[o] && C.isActive(chars[o])) };
    return out;
  }

  function primaryWeaponId(c) {
    const w = c.weapons.find((x) => x.id !== c.sidearm && !Items.weaponBroken(x));
    return w ? w.id : null;
  }

  function spellShort(c, opt) {
    if (opt.power) return opt.power.left === 0 ? 'No charges left' : null;
    if (!G.Magic) return null;
    if (opt.unprepped) return G.Magic.overchannelCost(opt.spell.tier) > G.Magic.overchannelRoom(c) ? 'Too spent to overchannel' : null;
    return G.Magic.prepCount(c, opt.prep) > 0 ? null : 'No prep left';
  }

  // Why an attack can't be made right now, or null.
  function attackUnavailable(enc, c, opt) {
    if (opt.ranged && opt.weaponId && !opt.natural && C.ammoLeft(c, opt) <= 0) return opt.arrowHead ? `No ${opt.arrowHead}s` : 'No arrows';
    if (opt.spell) return spellShort(c, opt);
    return null;
  }

  function hookWeapon(c) {
    const w = C.wieldedWeapon(c);
    return w && WEAPONS[w.type].hook && C.rank(c, 'hook');
  }

  function defenseUnavailable(c, kind, attackDecl, chars, enc) {
    if (C.isPinned(c)) return 'Pinned';
    // Committed to a Powerful blow, a drawn bow or a gathered spell (CONFIG.clock.exposes): no block or parry until it lands.
    const held = enc && enc.committed && enc.committed[c.id];
    if (held && held.option && held.option.exposes && (CONFIG.clock.exposes.guards || []).includes(kind)) return 'Committed';
    const opt = attackDecl ? attackDecl.option : null;
    const parry = kind === 'parry' || kind === 'offParry';
    // A spell bolt can't be parried or blocked (PROVISIONAL, the user's call), except with gear made for it
    // (enchantments.yaml blockSpells on a shield, parrySpells on a weapon). It can be dodged.
    if (parry && opt && opt.spell && !(C.weaponStrike(parryingWeapon(c, kind)).parrySpells)) return "Can't parry a spell";
    if (parry && opt && !opt.spell && opt.ranged && !CONFIG.archery.parry) return "Can't parry an arrow";
    if (kind === 'block' && opt && opt.spell && CONFIG.defense.blockSpells === false && !(c.shield && Items.enchantsOf(c.shield).some((e) => e.blockSpells))) return "Can't block a spell";
    if (parry && opt && opt.mode === 'power' && opt.motion !== 'thrust' && CONFIG.defense.noParryVsPower) return "Can't parry a Powerful swing";

    if (kind === 'block' && !C.shieldReady(c)) return 'No ready shield';
    if (kind === 'offParry') {
      if (!C.offhandWeapon(c)) return 'No off-hand dagger';
      if (attackDecl && !(attackDecl.type === 'strike' && opt.motion === 'thrust')) return 'Only meets thrusts';
    }
    if (kind === 'parry') {
      if (!C.wieldedWeapon(c)) return 'No weapon';
      const atk = attackDecl ? chars[attackDecl.actor] : null;
      if (opt && opt.mode === 'power' && atk && C.rank(atk, 'juggernaut')) return 'Juggernaut';
    }
    if (kind === 'dodge' && c.status.prone) return 'Prone';
    if (kind === 'dodge' && opt && (opt.ranged || opt.spell) && CONFIG.defense.dodgeMeleeOnly) return opt.spell ? "Can't dodge a bolt" : "Can't dodge a missile";
    return null;
  }

  // Fear (the user, 2026-11-08): the frightened can't come closer to what frightens them (Conditions.fear: the
  // condition's src), and each beat their first action must be a step at least a square farther from it, unless no
  // step can (down, held, hemmed in). The source must still be up and on the field.
  function fearSource(enc, chars, c) {
    const f = G.Conditions && c && G.Conditions.fear(c);
    const s = f && f.src && chars[f.src];
    return s && C.isActive(s) && enc.pos[s.id] && enc.pos[c.id] ? s : null;
  }

  // The squares beside a frightened character that take it farther from its fear, and that it can step to now.
  function fleeSteps(enc, chars, c) {
    const src = fearSource(enc, chars, c);
    if (!src || c.status.prone || isGrappled(c) || C.inClinch(c) || G.Effects.has(c, 'noAct') || (G.Conditions && !G.Conditions.canMove(c))) return [];
    const me = enc.pos[c.id], from = enc.pos[src.id], d0 = dist(me, from);
    const out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const q = { x: me.x + dx, y: me.y + dy };
      if ((!dx && !dy) || dist(q, from) <= d0) continue;
      if (G.Terrain && (!G.Terrain.passable(enc, q.x, q.y) || (enc.tiles && !G.Terrain.canStand(enc, q.x, q.y, c)))) continue;
      if (enc.ids.some((o) => o !== c.id && C.isActive(chars[o]) && enc.pos[o] && enc.pos[o].x === q.x && enc.pos[o].y === q.y)) continue;
      let squares = 1;
      if (G.Terrain && enc.tiles) {
        const pc = G.Terrain.pathCost(enc, me, q, c, foeSquares(enc, chars, c));
        if (!pc.reaches) continue;
        squares = pc.cost;
      }
      out.push(q);
    }
    return out;
  }

  // Must this character still step away from its fear before anything else this beat?
  function mustFlee(enc, chars, c) {
    return !!c && !(enc.fled || {})[c.id] && fleeSteps(enc, chars, c).length > 0;
  }

  // What a condition forbids this declaration (calmed, mesmerized, enraged, frightened, blind).
  function conditionForbids(enc, chars, c, decl) {
    if (!G.Conditions) return null;
    const F = (f) => G.Effects.has(c, f);
    if (F('noAct') && decl.type !== 'wait' && decl.type !== 'concede') return G.Conditions.has(c, 'paralyzed') ? 'Paralyzed' : 'Mesmerized';
    const attack = decl.type === 'strike' || (ATTACK_TYPES.includes(decl.type) && decl.type !== 'strike') || (decl.type === 'cast' && decl.option && decl.option.target === 'foe');
    if (attack && F('noAttack')) return 'Calmed: won\'t attack';
    if (DEFENSE_TYPES.includes(decl.type) && F('noGuard')) return 'In a frenzy: no guards';
    const fear = fearSource(enc, chars, c);
    if (fear) {
      if (decl.type === 'move') { if (dist(decl.to, projectedPos(enc, fear.id)) < dist(projectedPos(enc, c.id), projectedPos(enc, fear.id))) return 'Too afraid to close'; }
      else if (!['standUp', 'tearFree', 'break'].includes(decl.type) && mustFlee(enc, chars, c)) return `Afraid: first step away from ${fear.name}`;
    }
    if (F('blind') && decl.type === 'strike' && decl.target && dist(projectedPos(enc, c.id), projectedPos(enc, decl.target)) > 1) return 'Blinded: only at arm\'s reach';
    if (decl.target && chars[decl.target] && unseenBy(enc, chars, chars[decl.target], c)) return 'Can\'t see them';
    return null;
  }

  // An unseen character (Bless + Veil, a veiling circlet) can't be picked out by a foe farther than arm's reach.
  function unseenBy(enc, chars, t, viewer) {
    if (!t || !viewer || t.side === viewer.side || !enc.pos[t.id] || !enc.pos[viewer.id]) return false;
    const near = dist(enc.pos[t.id], enc.pos[viewer.id]) <= 1;
    if (!near && enc.dark && !G.Effects.has(viewer, 'darksight') && !litAt(enc, chars, enc.pos[t.id])) return true;
    if (!G.Conditions || !G.Effects.has(t, 'unseen')) return false;
    if (G.Effects.has(t, 'feign')) return true;
    return !near;
  }
  // A fight in the dark (enc.dark, set by the game: { lit: {"x,y": 1} the place's lights, carry: {side: r} }): a square is
  // lit by a place light, or within `r` of a standing fighter of a side carrying a light (in their line of sight).
  // Darkness hides a foe beyond arm's reach (unseenBy). Lit everywhere when enc.dark is unset.
  function litAt(enc, chars, q) {
    const D = enc.dark;
    if (!D || (D.lit && D.lit[q.x + ',' + q.y])) return true;
    for (const id of enc.ids) {
      const c = chars[id], p = enc.pos[id], r = (D.carry || {})[c && c.side];
      if (!r || !p || !C.isActive(c)) continue;
      if ((p.x - q.x) ** 2 + (p.y - q.y) ** 2 > r * r + 1) continue;
      if (!(G.Terrain && enc.tiles && dist(p, q) >= 2 && G.Terrain.lineCheck(enc, p, q, 'sight').blocked)) return true;
    }
    return false;
  }

  // Check an action and work out its cost. Returns { err } or { ticks, lead, stamina }; fills in decl.option.
  function validate(enc, chars, decl) {
    const id = currentActor(enc);
    if (decl.actor !== id) return { err: 'Not their time to act' };
    const c = chars[id];
    const forbid = conditionForbids(enc, chars, c, decl);
    if (forbid) return { err: forbid };
    if (decl.type === 'standUp' && C.cannotStand(c)) return { err: 'The leg will not hold them' };
    let ticks, lead, stamina;
    if (DEFENSE_TYPES.includes(decl.type)) return { err: 'Defences are reactions: you offer them when a blow comes' };
    if (decl.type === 'strike') {
      const key = C.optionKey(decl.option);
      const opt = C.attackOptions(c).find((o) => C.optionKey(o) === key);
      if (!opt) return { err: 'Attack not available' };
      const why = attackUnavailable(enc, c, opt);
      if (why) return { err: why };
      if (!decl.target || !chars[decl.target]) return { err: 'Choose a target' };
      const dd = dist(enc.pos[id], enc.pos[decl.target]);
      if (dd > opt.maxRange) return { err: 'Out of reach' };
      if (dd < (opt.minRange || 1)) return { err: 'Too close' };
      // An aimed blow (CONFIG.locations.aim): the location travels with the option (defence odds, the hit).
      const L = CONFIG.locations;
      if (decl.location && !(L && L.order.includes(decl.location))) return { err: 'No such place to aim at' };
      decl.option = decl.location && !opt.spell ? Object.assign({}, opt, { aim: decl.location }) : opt;
      ({ ticks, lead, stamina } = opt);
    } else if (decl.type === 'cast') {
      if (!G.Magic || !decl.option) return { err: 'Choose a spell' };
      const key = decl.option.spellKey;
      const opt = G.Magic.spellOptions(c).find((o) => o.kind === 'cast' && o.spellKey === key);
      if (!opt) return { err: 'Spell not available' };
      if ((!opt.power && !C.castingHands(c)) || (isGrappled(c) && opt.spell.shape !== 'blink' && !C.rank(c, 'steady_mind'))) return { err: 'Needs a free hand' };
      const why = spellShort(c, opt);
      if (why) return { err: why };
      if (opt.target === 'square') {
        if (!decl.at || !G.Terrain.inGrid(enc, decl.at.x, decl.at.y)) return { err: 'Choose a square' };
        const dd = dist(enc.pos[id], decl.at);
        if (dd > opt.maxRange || dd < opt.minRange) return { err: 'Out of range' };
      } else if (!decl.target || !chars[decl.target]) return { err: 'Choose a target' };
      decl.option = opt;
      ({ ticks, lead } = opt);
      stamina = 0;
    } else if (decl.type === 'move') {
      const from = enc.pos[id];
      const d = steps(from, decl.to);
      if (d === 0) return { err: 'Pick a different square' };
      if (c.status.prone || isGrappled(c) || C.inClinch(c)) return { err: c.status.prone ? 'Prone: stand up first' : 'Held fast' };
      // Walls are walked around; rough ground, brambles and climbing out of a pit cost extra.
      let squares = d;
      if (G.Terrain && enc.tiles) {
        if (!G.Terrain.canStand(enc, decl.to.x, decl.to.y, c)) return { err: G.Terrain.has(enc, decl.to.x, decl.to.y, 'deep') ? 'Deep water' : 'A wall stands there' };
        const pc = G.Terrain.pathCost(enc, from, decl.to, c, foeSquares(enc, chars, c));
        if (!pc.reaches) return { err: 'No way through' };
        squares = pc.cost;
      }
      if (C.holding(c) && d > 1) return { err: 'Dragging someone: one square at a time' };
      if (enc.ids.some((o) => o !== id && C.isActive(chars[o]) && enc.pos[o].x === decl.to.x && enc.pos[o].y === decl.to.y)) return { err: 'Someone stands there' };
      // Allies can be passed; a foe on the way has to be gone around (the path does, where there is a way).
      const route = G.Terrain ? G.Terrain.path(enc, from, decl.to, c, foeSquares(enc, chars, c)) : [decl.to];
      if (route.some((q) => enc.ids.some((o) => chars[o].side !== c.side && C.isActive(chars[o]) && enc.pos[o].x === q.x && enc.pos[o].y === q.y))) return { err: 'A foe is in the way' };
      // Afraid: no square of the way may come closer to the fear than where the move began.
      const fear = fearSource(enc, chars, c);
      if (fear && route.some((q) => dist(q, enc.pos[fear.id]) < dist(from, enc.pos[fear.id]))) return { err: 'Too afraid to close' };
      if (squares > C.squaresIn(c, CONFIG.clock.moveMax) && squares > 1) return { err: 'Too far for one move' };
      ({ ticks, lead, stamina } = C.actionCost(c, 'move', { ticks: C.moveTicks(c, squares) }));
      decl.from = from;
      decl.squares = squares;
    } else {
      if (!ACTIONS[decl.type] || decl.type === 'wait') return { err: 'Unknown action' };
      ({ ticks, lead, stamina } = C.actionCost(c, decl.type));
      if (['trip', 'disarm', 'shove', 'bandage', 'bait', 'readIntent'].concat(GRAPPLE_STEPS).includes(decl.type) && !decl.target) return { err: 'Choose a target' };
      if (ATTACK_TYPES.includes(decl.type) || decl.type === 'bait' || decl.type === 'readIntent' || decl.type === 'demoralize' || decl.type === 'nameWeakness') {
        const m = legalActions(enc, chars, id).maneuvers.find((x) => x.type === decl.type);
        if (!m || !m.targets.some((t) => t.id === decl.target && t.inReach)) return { err: 'Not possible from here' };
      }
      if (decl.type === 'drink') {
        const o = legalActions(enc, chars, id).other.find((x) => x.type === 'drink' && decl.option && x.option.good === decl.option.good);
        if (!o) return { err: 'None to drink' };
        if (!o.targets.some((t) => t.id === decl.target)) return { err: 'Choose a target' };
      }
      if (FEAT_OTHER.includes(decl.type)) {
        const o = legalActions(enc, chars, id).other.find((x) => x.type === decl.type);
        if (!o) return { err: 'Not possible now' };
        if (o.targets && !o.targets.some((t) => t.id === decl.target)) return { err: 'Choose a target' };
      }
    }
    if (isSpent(c, stamina)) return { ticks, lead, stamina, spent: true };
    if (!canPay(c, stamina)) return { err: 'Too exhausted' };
    return { ticks, lead, stamina };
  }

  // Take an action: its ticks go on the clock; with no lead it resolves at once, with whatever reactions it draws
  // (defences, opportunity strikes), else it lands when the lead is up (landAction) and others act in between. Then
  // the timeline moves on. io: { roller, react }. Returns an error string or null.
  async function act(enc, chars, decl, io) {
    if (enc.phase !== 'act') return 'Not now';
    // Ready is a wait with a blow set: it goes through submit, as a wait does.
    if (decl.type === 'ready') return submit(enc, chars, decl, io);
    const v = validate(enc, chars, decl);
    if (v.err) return v.err;
    const id = decl.actor;
    const me = chars[id];
    decl.ticks = v.ticks;
    decl.lead = v.lead || 0;
    decl.stamina = v.stamina;
    if (v.spent) decl.spent = true;
    decl.n = ++enc.seq;
    decl.tick = enc.now;
    decl.beat = enc.beat;
    if (decl.target) decl.targetWasDown = !C.isActive(chars[decl.target]);
    // Playing dead ends with any action; striking or casting gives the unseen away.
    if (G.Conditions && G.Conditions.has(me, 'feigning') && decl.type !== 'feign') { G.Conditions.remove(me, 'feigning'); log(enc, `${me.name} is not dead after all.`, 'pass'); }
    // Backstab (unseen) and Charge (the move just before it): a melee blow made heavier, before the unseen is given away.
    if (decl.type === 'strike' && !decl.option.ranged && !decl.option.spell) {
      const extra = (C.rank(me, 'backstab') && G.Effects.has(me, 'unseen') ? 3 : 0) + (me.status.charging ? 2 : 0);
      if (extra) {
        const dmg = decl.option.damage.slice();
        dmg[C.mainIndex(dmg)] += extra;
        decl.option = Object.assign({}, decl.option, { damage: dmg });
        log(enc, `${me.name} ${me.status.charging ? 'charges in' : 'strikes from the shadows'} (+${extra}).`, 'pass');
      }
    }
    if (decl.type !== 'move') me.status.charging = null;
    if (G.Conditions && G.Conditions.has(me, 'unseen') && (ATTACK_TYPES.includes(decl.type) || (decl.type === 'cast' && decl.option.target !== 'ally'))) {
      G.Conditions.remove(me, 'unseen');
      log(enc, `${me.name} comes back into view.`, 'pass');
    }
    enc.clock[id] = enc.now + v.ticks;
    if (enc.released) delete enc.released[id];
    enc.decls.push(decl);
    enc.phase = 'acting';
    if (decl.lead > 0) {
      decl.lands = enc.now + decl.lead;
      enc.pending.push({ decl, at: decl.lands });
      enc.committed[id] = decl;
      const t = decl.target && chars[decl.target] ? ` at ${chars[decl.target].name}` : '';
      log(enc, `${me.name} begins ${describeAction(decl)}${t}: it lands at tick ${decl.lands}${decl.option && decl.option.exposes ? ', no block or parry till then' : ''}.`, 'pass');
    } else {
      await perform(enc, chars, decl, io);
      afterAction(enc, chars);
    }
    release(enc, chars, id);
    await advance(enc, chars, io);
    return null;
  }

  // What an action does when it takes effect (at once, or when its lead is up).
  async function perform(enc, chars, decl, io) {
    const id = decl.actor;
    try {
      if (decl.type === 'move') await resolveMove(enc, chars, decl, io);
      else {
        await resolveAction(enc, chars, decl, io, Object.assign({}, enc.pos));
        // Flurry: the second thrust of the pair, at once, if the first left them standing.
        if (decl.type === 'strike' && decl.option.flurry && C.isActive(chars[id]) && C.isActive(chars[decl.target])) {
          log(enc, `${chars[id].name} thrusts again.`, 'pass');
          const sd = Object.assign({}, decl, { n: ++enc.seq, ticks: 0, stamina: 0, flurrySecond: true });
          enc.decls.push(sd);
          await resolveAction(enc, chars, sd, io, Object.assign({}, enc.pos));
          sd.done = true;
        }
        if (decl.type === 'strike' && decl.option.whirlwind) await whirlwind(enc, chars, chars[id], decl, io);
        else if (decl.type === 'strike') await sweep(enc, chars, chars[id], decl, io);
        if (decl.type === 'strike' && !decl.targetWasDown && chars[decl.target] && !C.isActive(chars[decl.target])) await cleave(enc, chars, chars[id], decl, io);
      }
    } finally {
      decl.done = true;
    }
  }

  // The squares of c's foes still standing, as "x,y": a walk goes around them.
  function foeSquares(enc, chars, c) {
    const out = new Set();
    for (const o of enc.ids) if (chars[o] && chars[o].side !== c.side && C.isActive(chars[o]) && enc.pos[o]) out.add(enc.pos[o].x + ',' + enc.pos[o].y);
    return out;
  }

  // A move, square by square: around walls, past allies (not foes), into and out of foes' reach (see
  // opportunities(); a hit stops the move), into runes, pits and hazards. Ticks for squares not walked are given back.
  async function resolveMove(enc, chars, d, io) {
    const a = chars[d.actor];
    if (!payStamina(enc, a, d.stamina)) return;
    const state = { provoked: {}, within: {} };
    // Counter Step: a good dodge in the last beat's worth of ticks makes the next move's first square free and unanswered.
    const counter = a.status.counterStep != null && enc.now - a.status.counterStep <= CONFIG.clock.beat && !C.holding(a);
    if (counter) a.status.counterStep = null;
    const dragged = C.holding(a) ? chars[C.holding(a)] : null;
    const start = { x: enc.pos[a.id].x, y: enc.pos[a.id].y };
    const route = dragged ? [d.to] : G.Terrain ? G.Terrain.path(enc, enc.pos[a.id], d.to, a, foeSquares(enc, chars, a)) : [d.to];
    let walked = 0, why = '', diagonals = 0;
    for (const q of route) {
      const from = enc.pos[a.id];
      state.free = counter && walked === 0;
      // Unstoppable: a blow that lands does not stop the move.
      if (await opportunities(enc, chars, a, from, q, state, io) && !C.rank(a, 'unstoppable')) { why = 'stopped'; break; }
      if (!C.isActive(a)) { why = 'stopped'; break; }
      if (enc.ids.some((o) => o !== a.id && chars[o].side !== a.side && C.isActive(chars[o]) && enc.pos[o].x === q.x && enc.pos[o].y === q.y)) { why = 'blocked'; break; }
      enc.pos[a.id] = { x: q.x, y: q.y };
      if (dragged) { enc.pos[dragged.id] = { x: from.x, y: from.y }; }
      walked += G.Terrain && enc.tiles ? G.Terrain.stepCost(enc, q.x, q.y, a) : 1;
      // Every second diagonal step counts two (Combat.steps).
      if (q.x !== from.x && q.y !== from.y && ++diagonals % 2 === 0) walked += 1;
      if (G.Terrain && enc.tiles && (await G.Terrain.enter(enc, chars, a, q.x, q.y, io && io.roller, (t) => log(enc, t, 'hit')))) { why = 'stops'; break; }
    }
    const at = enc.pos[a.id];
    // Fear: a step farther from it is the step the beat owed (Combat.mustFlee).
    const fear = fearSource(enc, chars, a);
    if (fear && walked && dist(at, enc.pos[fear.id]) > dist(start, enc.pos[fear.id])) (enc.fled || (enc.fled = {}))[a.id] = true;
    if (dragged && walked) log(enc, `${a.name} drags ${dragged.name} to (${at.x + 1}, ${at.y + 1}).`);
    else if (walked) log(enc, `${a.name} moves to (${at.x + 1}, ${at.y + 1})${at.x !== d.to.x || at.y !== d.to.y ? ' and gets no farther' : ''}.`);
    else if (why === 'blocked') log(enc, `${a.name}'s way is blocked.`, 'fizzle');
    if ((why || (counter && walked)) && C.isActive(a)) {
      // Stopped short: the ticks of the squares not walked are given back, but a move always costs a tick. After a
      // Counter Step the first square is free.
      const paid = counter ? Math.max(0, walked - 1) : walked;
      const used = paid ? C.moveTicks(a, paid) : counter ? 0 : CONFIG.clock.min;
      const back = Math.max(0, d.ticks - used);
      if (back) { enc.clock[a.id] -= back; d.ticks -= back; }
      if (counter && walked) log(enc, `${a.name} steps off the dodge.`, 'pass');
    }
    // Charge: two squares or more, ending beside a foe.
    if (C.rank(a, 'charge') && walked >= 2 && C.isActive(a) && enc.ids.some((o) => chars[o].side !== a.side && C.isActive(chars[o]) && dist(enc.pos[a.id], enc.pos[o]) <= 1)) a.status.charging = true;
    d.to = { x: at.x, y: at.y };
  }

  // How a declaration looks to a given viewer (Feint vs Read Attack).
  function describeDecl(enc, chars, d, viewerId) {
    return describeBare(enc, chars, d, viewerId);
  }

  function describeBare(enc, chars, d, viewerId) {
    const a = chars[d.actor];
    const t = d.target ? chars[d.target] : null;
    const tn = t ? t.name : '';
    if (d.type === 'strike') {
      const hidden = viewerId !== d.actor && C.rank(a, 'feint') > 0 && feintScore(a) > (viewerId ? readScore(chars[viewerId]) : 0);
      if (hidden) return { text: `${a.name}: strike at ${tn}`, hidden: true };
      const w = d.option.weaponId ? a.weapons.find((x) => x.id === d.option.weaponId) : null;
      return { text: `${a.name}: ${d.option.label}${w ? ' with ' + Items.itemName(w) : ''} at ${tn} [${d.ticks} ticks]` };
    }
    if (DEFENSE_TYPES.includes(d.type)) {
      const vs = d.against && chars[d.against] ? ` ${chars[d.against].name}` : '';
      return { text: `${a.name}: ${ACTIONS[d.type].name.toLowerCase()} against${vs} [${d.ticks} ticks]` };
    }
    if (d.type === 'move') return { text: `${a.name}: move to (${d.to.x + 1}, ${d.to.y + 1}) [${d.ticks} ticks]` };
    if (d.type === 'wait') return { text: `${a.name}: waits` };
    if (d.type === 'ready') return { text: `${a.name}: readies a blow` };
    if (d.type === 'cast') return { text: `${a.name}: casts ${d.option.label} ${d.at ? `at (${d.at.x + 1}, ${d.at.y + 1})` : `on ${tn}`} [${d.ticks} ticks]` };
    return { text: `${a.name}: ${ACTIONS[d.type].name.toLowerCase()}${tn ? ' ' + tn : ''} [${d.ticks} ticks]` };
  }

  // ---- Damage pipeline ---------------------------------------------------
  // Pure: works out what a hit would do (before d4 hit-location rolls).
  function magicalWeapon(c, option) {
    const w = option && option.weaponId && c.weapons ? c.weapons.find((x) => x.id === option.weaponId) : null;
    return !!(w && Items.enchantsOf(w).length);
  }

  function passesThrough(attacker, target, option) {
    return !!(G.Effects.has(target, 'incorporeal') && !option.spell && !magicalWeapon(attacker, option));
  }

  // A hit result that does nothing (the base the special cases fill in).
  // point, cut, crush: the points past the armor (pts, their sum, makes the wound); blunt: what winds; stamina: taken
  // point for point (a spell's chill or a burn's heat).
  function blankHit() {
    return { vec: [0, 0, 0], P: 0, S: 0, B: 0, armored: false, point: 0, cut: 0, crush: 0, blunt: 0, stamina: 0, pts: 0, kind: null, sev: 0, bleed: 0, winding: 0, downP: 0, killP: 0, converted: 0, durLoss: 0, mitigated: { P: 0, S: 0, B: 0 }, noBleed: true, bleedFactor: 1 };
  }

  // What a spell of some element does to the target: its element's keyword times `magic` (every spell).
  function spellMult(target, el) {
    return C.damageMult(target, el) * C.damageMult(target, 'magic');
  }

  // How a fighter going down is told: a collapse (R3) or, from wounds, down.
  function downWord(c) {
    return C.collapsed(c) ? 'collapses' : 'goes down';
  }

  // Beats after the one it began in that a collapse lasts (CONFIG.stamina.collapse): fewer with WIL; Second Wind: none.
  function collapseBeats(c) {
    const K = CONFIG.stamina.collapse;
    if (C.rank(c, 'second_wind')) return 0;
    return Math.max(0, K.beats - Math.floor(C.attr(c, 'WIL') / K.perWil));
  }

  // The beat at which a collapsed fighter comes round (what everyone can see), or null.
  function comesRoundAt(enc, c) {
    if (!C.collapsed(c)) return null;
    const r = c.status.collapsed.beat != null ? c.status.collapsed.beat : enc.beat;
    return r + 1 + collapseBeats(c);
  }

  // How hard a weapon blow lands for the striker's stamina left (of their fresh stamina, so weariness tells too):
  // CONFIG.vigor.full at full, .empty at none, straight between. Spells, shots and the tireless are untouched.
  function vigorMult(a, option) {
    const V = CONFIG.vigor;
    if (!V || !a || option.spell || option.ranged || C.tireless(a)) return 1;
    if (option.spent && V.spent != null) return V.spent;
    const fresh = C.freshStamina(a);
    const f = fresh > 0 ? Math.max(0, Math.min(1, (a.stamina || 0) / fresh)) : 1;
    return V.empty + (V.full - V.empty) * f;
  }

  // Hero mode (CONFIG.hero): a hero's blows land harder and blows on a hero land softer.
  function heroMult(attacker, target) {
    const H = CONFIG.hero;
    if (!H) return 1;
    return (attacker && attacker.hero ? H.dealt || 1 : 1) * (target.hero ? H.taken || 1 : 1);
  }

  function computeHit(attacker, target, option, flags) {
    flags = flags || {};
    // Immune to the spell (resist 0 for its element, or for `magic`, every spell: a golem and mind or life magic).
    if (option.spell && spellMult(target, option.spell.element) === 0) {
      return Object.assign(blankHit(), { magicImmune: true });
    }
    if (option.spell && CONFIG.magic.energyMitigation && CONFIG.magic.energyMitigation[option.spell.element] != null) return computeFire(attacker, target, option, flags);
    if (option.spell && option.spell.element === 'life') return computeLife(attacker, target, option, flags);
    const v = option.damage.slice();
    // Vigor (CONFIG.vigor): a fresh fighter hits harder than a spent one.
    const vm = vigorMult(attacker, option);
    if (vm !== 1) for (let i = 0; i < 3; i++) v[i] = Math.round(v[i] * vm);
    // Incorporeal (a spectre): blows from weapons without an enchantment pass through.
    if (passesThrough(attacker, target, option)) v[0] = v[1] = v[2] = 0;
    const st = target.status;
    const prone = st.prone;
    // A pinned body gives up its gaps and its armor; a paralyzed one (helpless) only its gaps: the point gets through
    // at any margin but still meets the padding's P mitigation (combat-enhancement.md (git history) §20, PROVISIONAL).
    const pinned = C.isPinned(target);
    const open = pinned || G.Effects.has(target, 'helpless');
    if (!flags.carried && isCramped(attacker, option, flags.distance)) {
      if (CONFIG.range.closeRule === 'blunt') {
        const total = v[0] + v[1] + v[2];
        v[0] = 0; v[1] = 0; v[2] = Math.floor(total * CONFIG.range.closeMult);
      } else for (let i = 0; i < 3; i++) v[i] = Math.floor(v[i] * CONFIG.range.closeMult);
    }
    // A cut carried on into a second location (flags.carried) has had all of this already.
    if (!flags.carried) {
      if (option.ranged && option.longRange && flags.distance > option.longRange && !C.rank(attacker, 'far_shot')) v[C.mainIndex(v)] = Math.max(0, v[C.mainIndex(v)] - CONFIG.range.longRangePenalty);
      if (prone) v[C.mainIndex(v)] += CONFIG.maneuver.proneDamageBonus;
      if (flags.pack) v[C.mainIndex(v)] += flags.pack; // pack hunters: allies at the target's side
      if (flags.half) for (let i = 0; i < 3; i++) v[i] = Math.floor(v[i] / 2);
      // Resistances by damage keyword (C.damageMult): piercing, slashing and blunt, e.g. a skeleton takes no
      // piercing and half slashing; only blunt breaks bones cleanly. A spell's blow also answers to its element.
      // Name the Weakness: its resistances (not its weaknesses) count for nothing for now.
      const named = G.Effects.has(target, 'named');
      ['P', 'S', 'B'].forEach((k, i) => { const m = C.damageMult(target, k); if (m !== 1 && !(named && m < 1)) v[i] = Math.floor(v[i] * m); });
      if (option.spell) { const m = spellMult(target, option.spell.element); if (m !== 1 && !(named && m < 1)) for (let i = 0; i < 3; i++) v[i] = Math.floor(v[i] * m); }
      // Bane Lore: a creature's body known, not a person's.
      if (target.monster && attacker && C.rank(attacker, 'bane_lore')) v[C.mainIndex(v)] += C.rank(attacker, 'bane_lore');
      const hm = heroMult(attacker, target);
      if (hm !== 1) for (let i = 0; i < 3; i++) v[i] = Math.round(v[i] * hm);
    }
    // Stoneskin, barkskin, a shield of force: protection that isn't armor.
    if (G.Conditions) ['P', 'S', 'B'].forEach((k, i) => { v[i] = Math.max(0, v[i] - G.Conditions.mitigation(target, k, attacker)); });

    const weapon = option.weaponType ? WEAPONS[option.weaponType] : null;
    const coupDeGrace = weapon && weapon.dagger && C.rank(attacker, 'coup_de_grace') && (prone || open);
    const base = { v: v.slice(), prone, pinned, open, weapon, coupDeGrace, maxSev: C.maxSevFrom(attacker) };
    const memo = flags.memo || new Map();
    const at = (loc, m) => hitAt(attacker, target, option, base, loc, m, memo);
    // One margin and one place (applyHit, and each branch of hitOutcomes): the blow as it falls.
    if (flags.margin != null && (flags.location || option.aim || !CONFIG.locations || !bodyBlow(target, option))) return at(flags.location || option.aim || null, flags.margin);
    // Otherwise the expectation over the margins (flags.margins, else a blow nobody defends: marginsUndefended) and
    // the places it may land (by share, a high margin finding the worst-guarded place beside: blowBranches), which is
    // what the AI and the preview see.
    const parts = blowBranches(attacker, target, option, flags).map((b) => ({ w: b.w, h: at(b.loc, b.m) }));
    const res = blendMany(parts, target);
    if (flags.location || option.aim) res.location = flags.location || option.aim;
    return res;
  }

  // The branches of a blow: [{ loc, m, w }] over the margins (flags.margin, flags.margins, else the undefended
  // contest) and the places it lands: flags.location or the aim where given; else each place by its share, moved to
  // the worst-guarded place beside it (locations.next) at a margin of contest.shift or more.
  function blowBranches(attacker, target, option, flags) {
    const L = CONFIG.locations;
    const margins = flags.margin != null ? [{ m: flags.margin, p: 1 }] : flags.margins || marginsUndefended(attacker, target, option, flags.enc);
    const fixed = flags.location || option.aim || null;
    const located = L && bodyBlow(target, option);
    let acc = 0;
    const places = fixed || !located ? [{ loc: located ? fixed : null, w: 1 }] : L.order.map((l, i) => {
      const w = i === L.order.length - 1 ? Math.round((1 - acc) * 100) / 100 : Math.round((L.share[l] || 0) * 100) / 100;
      acc += w;
      return { loc: l, w };
    });
    const shift = CONFIG.contest && CONFIG.contest.shift;
    const out = [];
    for (const p of places) {
      if (!(p.w > 0)) continue;
      const moved = !fixed && p.loc && shift != null ? worstBeside(target, p.loc, true) : p.loc;
      for (const x of margins) if (x.p > 0) out.push({ loc: moved !== p.loc && x.m >= shift ? moved : p.loc, m: x.m, w: p.w * x.p, shifted: moved !== p.loc && x.m >= shift });
    }
    return out;
  }

  // How well a place is guarded (for a found gap and a carried cut): bare is worst, then the piece's mitigation.
  function guardAt(target, loc) {
    const p = C.armorAt(target, loc);
    if (!(p && p.durability > 0)) return -1;
    const m = C.armorInfo(target, loc).effMit;
    return m.P + m.S + m.B;
  }

  // The worst-guarded of the places beside `loc` (locations.next), with `loc` itself among them when `self`; the
  // first in that order on a tie (so a place no worse than those beside it keeps the blow).
  function worstBeside(target, loc, self) {
    const L = CONFIG.locations;
    const next = (L && L.next && L.next[loc]) || [];
    const cands = (self ? [loc] : []).concat(next);
    if (!cands.length) return null;
    let best = cands[0], g = guardAt(target, best);
    for (const c of cands.slice(1)) { const x = guardAt(target, c); if (x < g) { best = c; g = x; } }
    return best;
  }

  // loc null: nowhere in particular (no locations, or a spell that doesn't land on a place): the armor is the
  // piece over all of it. m: the blow's margin. memo keeps the armor over each place, and armorHit's work for a place and a
  // way (through or turned), within one computeHit or hitOutcomes.
  function hitAt(attacker, target, option, base, loc, m, memo) {
    const { v, prone, pinned, open, weapon, coupDeGrace, maxSev } = base;
    const L = CONFIG.locations;
    const armorLoc = loc || (L ? L.order[0] : null);
    const piece = armorLoc ? C.armorAt(target, armorLoc) : target.armor;
    // A body down or collapsed keeps its armor; Coup de Grace finds the gap in it.
    const armored = !!(piece && piece.durability > 0 && !coupDeGrace);
    const worn = 'armor|' + (armorLoc || '');
    let ai = memo ? memo.get(worn) : null;
    if (!ai) { ai = armorLoc ? C.armorInfo(target, armorLoc) : C.armorInfo(target); if (memo) memo.set(worn, ai); }
    const ctx = { v, prone, pinned, open, weapon, armored, piece, loc, ai };
    const need = pierceNeed(attacker, option, ctx);
    const way = need == null ? null : m >= need ? 'through' : 'turned';
    const key = (loc || '') + '|' + way;
    let r = memo ? memo.get(key) : null;
    if (!r) {
      r = armorHit(attacker, target, option, ctx, way);
      r.location = loc;
      r.piece = armored ? piece : null;
      if (need != null) { r.pierceNeed = need; r.punch = option.punch || 0; r.resist = ctx.ai.pierce.resist; }
      if (memo) memo.set(key, r);
    }
    const res = Object.assign({}, r);
    res.margin = m;
    res.vitalAt = vitalThreshold(target, option, res, loc, pinned);
    const reach = res.vitalKind === 'S' ? res.cut : res.point;
    res.vital = reach > 0 && m >= res.vitalAt;
    res.maxSev = maxSev;
    return woundOutcome(target, option, res, loc);
  }

  // The expectation over several outcomes [{w, h}] (weights summing to 1): margins and places. The points, the
  // severity, bleeding, winding, downP and killP are expected values; besides them sevP (the chance of each severity,
  // 0 to 5), vitalP (the chance of a vital wound) and throughP (the chance a point gets through armor).
  function blendMany(parts, target) {
    const out = Object.assign({}, parts[0].h);
    const keys = ['point', 'cut', 'crush', 'blunt', 'stamina', 'pts', 'sev', 'bleed', 'winding', 'downP', 'killP', 'durLoss', 'converted'];
    // (Rounded to a billionth: forty-odd branches leave float dust on a number every branch agrees on.)
    const sum = (f) => Math.round(parts.reduce((n, p) => n + f(p.h) * p.w, 0) * 1e9) / 1e9;
    for (const k of keys) out[k] = sum((h) => h[k] || 0);
    out.mitigated = {};
    for (const k of ['P', 'S', 'B']) out.mitigated[k] = sum((h) => h.mitigated[k]);
    out.armored = parts.some((p) => p.h.armored);
    out.sevP = new Array(CONFIG.wounds.severity.length + 1).fill(0); out.vitalP = 0; out.throughP = 0;
    let pointed = 0;
    for (const p of parts) {
      const h = p.h;
      out.sevP[h.sev || 0] += p.w;
      if (h.vital) out.vitalP += p.w;
      if (h.pierce) { pointed += p.w; if (h.pierce === 'through') out.throughP += p.w; }
    }
    out.sevP = out.sevP.map((x) => Math.round(x * 1e9) / 1e9);
    out.throughP = pointed > 0 ? out.throughP / pointed : null;
    const p0 = parts[0].h;
    out.pierce = parts.every((p) => p.h.pierce === p0.pierce) ? p0.pierce : null;
    out.kind = parts.every((p) => p.h.kind === p0.kind) ? p0.kind : null;
    out.vital = false; out.location = null; out.piece = null; out.margin = null;
    return out;
  }

  // Cramped: inside the weapon's reach.min (a spear's point at range 1), in a clinch with a weapon that
  // isn't closeOK (a sword, a spear), or wielding a weapon while held in a grapple. Under the 'blunt' rule
  // the blow lands as a fraction of its force, all blunt (pommel, haft, guard).
  function isCramped(attacker, option, distance) {
    return !!((distance === 1 && option.closePenalty) ||
      (option.clinchPenalty && attacker.status && C.inClinch(attacker) && (distance == null || distance <= 1)) ||
      (CONFIG.grappledWeaponsCramped && option.weaponId && !option.ranged && isGrappled(attacker)));
  }

  // CONFIG.pierce: the margin at or above which a point gets through the armor where it lands (its punch as a share
  // of the armor's resist, + perMargin a point of margin, reaching 1), less what helps (Find the Gap, Spot Weakness, a
  // prone target, a half-sword thrust); −Infinity for a pinned or helpless body (its gaps are open). null: no point, or no armor there.
  function pierceNeed(attacker, option, ctx) {
    const P = CONFIG.pierce;
    const pierce = ctx.ai.pierce;
    if (!ctx.armored || !(ctx.v[0] > 0) || option.spell || !pierce) return null;
    if (ctx.open || !(pierce.resist > 0)) return -Infinity;
    let bonus = 0;
    for (const [f, b] of Object.entries(P.feats || {})) if (C.rank(attacker, f)) bonus += b;
    if (ctx.prone) bonus += P.prone || 0;
    if (option.halfSword) bonus += P.halfSword || 0;
    return Math.ceil((1 - (option.punch || 0) / pierce.resist) / P.perMargin - 1e-9) - bonus;
  }

  // What a blow does to this target, armored or not. way (CONFIG.pierce): 'through' — the piercing past the armor's P
  // mitigation reaches the body whole; 'turned' — it lands as blunt instead; null — no point, or no armor.
  function armorHit(attacker, target, option, ctx, way) {
    const { v, weapon, armored, ai, piece } = ctx;
    let [P, S, B] = v;
    // Force that changes form on the armor (a turned point, a cut's force through mail) lands as blunt, and answers
    // to the blunt keyword (C.damageMult): a golem immune to blunt takes nothing from an arrow its body turns.
    const toBlunt = C.damageMult(target, 'B');
    if (way === 'turned') { B += Math.round(P * CONFIG.pierce.deflectBlunt * toBlunt); P = 0; }
    const motion = option.motion === 'unarmed' ? 'swing' : option.motion;
    const res = { vec: [P, S, B], P, S, B, armored: false, point: 0, cut: 0, crush: 0, blunt: 0, stamina: 0, converted: 0, durLoss: 0, mitigated: { P: 0, S: 0, B: 0 }, pierce: way };

    if (armored) {
      res.armored = true;
      const mit = Object.assign({}, ai.effMit);
      // Arrows: armor (textile most) catches a shaft better than a thrust. (Arrowheads differ in punch.)
      if (option.arrowHead) {
        const A = CONFIG.archery;
        mit.P = Math.max(0, mit.P + ((A.vsArrows || {})[ai.type] || 0));
      }
      let ignoreB = 0;
      if (weapon && weapon.bluntMitigationIgnore) ignoreB += weapon.bluntMitigationIgnore;
      if (C.rank(attacker, 'crushing_blow')) ignoreB += 2;
      mit.B = Math.max(0, mit.B - ignoreB);
      // A pinned or helpless body: the point goes in at a gap (the armpit, the visor), past the P mitigation.
      const Pr = ctx.pinned && way === 'through' ? P : Math.max(0, P - mit.P);
      const Sr = Math.max(0, S - mit.S);
      const Br = Math.max(0, B - mit.B);
      res.mitigated = { P: P - Pr, S: S - Sr, B: B - Br };
      // Soft armor stops a cut unless the blow carries massive momentum (armor.yaml cutThrough): slashing past
      // it by more than that cuts through to the body; the rest lands as blunt.
      let Sc = Sr;
      if (ai.cutThrough != null && Sr > ai.cutThrough) {
        res.cut = Math.round(Sr - ai.cutThrough);
        res.cutThrough = res.cut;
        Sc = Sr - res.cut;
      }
      res.point = Pr;
      // Flexible armor (mail: armor.yaml transmit) passes more of a cut's force to the bone.
      res.converted = Math.round(Sc * Math.min(1, (CONFIG.conversion[motion] || 0) * ((C.modeOf(option) || {}).conversion || 1) * (ai.transmit || 1)) * toBlunt);
      res.blunt = Br + res.converted;
      // Plate spreads what is left of a blow over the whole body (armor.yaml dissipate): a cut or a point it
      // turns (glancing), less or nothing of a crushing blow (a mace, a hammer, a fist).
      const spread = ai.dissipate && (C.mainIndex(option.damage) === 2 ? ai.dissipate.crushing : ai.dissipate.glancing);
      if (spread > 0 && res.blunt > 0) {
        const kept = Math.floor(res.blunt * (1 - spread));
        res.dissipated = res.blunt - kept;
        res.blunt = kept;
      }
      // Wear: blunt, converted cuts and piercing.
      const pierceWear = P * (CONFIG.armorPierceWear || 0);
      res.durLoss = piece.type === 'padded' ? 0 : Math.round((B + res.converted + pierceWear) * (CONFIG.armorWearScale == null ? 1 : CONFIG.armorWearScale) * Items.wearMult(piece));
    } else {
      res.point = P;
      res.cut = S;
      res.blunt = B;
    }
    // Crushing: blunt past the armor beyond a threshold breaks bone as well as winding (on bare skin, crushBare).
    const I = CONFIG.impact;
    if (I && res.blunt > 0 && !C.tireless(target)) {
      const bare = !(piece && piece.durability > 0);
      const at = bare && I.crushBare != null ? I.crushBare : I.crushAt;
      const crush = Math.floor(Math.max(0, res.blunt - at * sizeOf(target)) / I.crushPer);
      if (crush > 0) { res.crush += crush; res.crushed = crush; }
    }
    // Tireless creatures have no stamina to wind: blunt breaks the frame, and they neither bleed nor take venom.
    if (C.tireless(target)) {
      res.crush += res.blunt;
      res.blunt = 0;
      res.noBleed = true;
    } else if (G.Effects.has(target, 'noBleed')) res.noBleed = true;
    // An untrained punch or kick winds only: no broken bones, nothing off a body that has no stamina to lose.
    if (option.staminaOnly) { res.crush = 0; res.crushed = 0; }
    const w = option.wound;
    res.vitalKind = w && w.kind === 'S' ? 'S' : 'P';
    res.bleedFactor = w ? w.bleed : 1;
    res.pts = res.point + res.cut + res.crush;
    res.kind = res.pts > 0 ? (res.point >= res.cut && res.point >= res.crush ? 'point' : res.cut >= res.crush ? 'cut' : 'crush') : null;
    return res;
  }

  // CONFIG.vital: the margin at or above which a wound here is vital (Infinity: never). The place's threshold
  // (wounds.vital; nowhere in particular, the share-weighted mean), + the armor there, − the blow's depth or
  // edge, + the body's size. Only a blow with a wound that can be vital (a point, an edge) on a body that has vitals.
  function vitalThreshold(target, option, res, loc, pinned) {
    const V = CONFIG.vital, w = option.wound;
    const W = CONFIG.wounds && CONFIG.wounds.vital;
    if (!V || !W || !w || !(w.vital > 0) || C.tireless(target)) return Infinity;
    let base;
    if (loc) base = W[loc];
    else {
      const L = CONFIG.locations;
      base = Math.round(L.order.reduce((n, l) => n + (W[l] == null ? 99 : W[l]) * (L.share[l] || 0), 0));
    }
    if (base == null) return Infinity;
    const armor = res.armored && res.piece && !(pinned && V.pinnedOpensArmor) ? (V.armor[res.piece.type] != null ? V.armor[res.piece.type] : V.otherArmor) : 0;
    return base + armor - vitalLower(w) + Math.round((V.perSize || 0) * (sizeOf(target) - 1));
  }

  // How much a blow's depth or edge lowers the margin it needs for a vital wound.
  function vitalLower(w) {
    return w && w.vital > 0 ? Math.round(CONFIG.vital.lower * w.vital) : 0;
  }

  // What a hit leaves (CONFIG.wounds): a wound whose severity comes from the points past the armor (a vital wound a
  // step worse), its bleeding, the winding of blunt that broke nothing (by the severity its blunt would be), and the
  // chances it takes the target down (downP) or, on a body already down, kills it (killP). loc: where it landed
  // (a spell that lands nowhere in particular wounds the torso).
  function woundOutcome(target, option, res, loc) {
    const K = CONFIG.wounds;
    // The worst a striker can deal (wounds.destroy: only a body bigger than a man destroys); a vital wound a step worse.
    const top = res.maxSev || C.maxSevFrom(null);
    let sev = res.pts > 0 ? Math.min(top, C.severityOf(target, res.pts)) : 0;
    if (res.vital && res.pts > 0) sev = Math.min(top, sev + 1);
    res.sev = sev;
    res.bleed = sev > 0 && !res.noBleed ? bleedOf(target, option, res, sev) : 0;
    const ws = res.blunt > 0 && !C.tireless(target) ? C.severityOf(target, res.blunt) : 0;
    res.winding = ws > 0 ? K.winding[Math.min(K.winding.length, ws) - 1] : 0;
    res.downP = downChance(target, loc || 'torso', sev);
    res.killP = sev > 0 && !target.hero && (C.isDown(target) || killsAt(target, loc || 'torso', sev)) ? 1 : 0;
    return res;
  }

  // A wound's bleeding (wounds.bleed): a cut by its severity, a point by its width; a vital wound more; a broadhead
  // half as much again; a big body bleeds less of itself.
  function bleedOf(target, option, res, sev) {
    const B = CONFIG.wounds.bleed;
    let n = 0;
    if (res.kind === 'cut') n = sev * B.cut;
    else if (res.kind === 'point') n = Math.ceil(sev * (res.bleedFactor || 1));
    if (n > 0 && res.vital) n += B.vital;
    const hd = option.arrowHead && CONFIG.archery.heads[option.arrowHead];
    if (hd && hd.bleed) n = Math.round(n * hd.bleed);
    return Math.max(0, Math.round(n / sizeOf(target)));
  }

  // Does a wound of this severity here kill outright (wounds.places[place].dead: a mortal head wound, a destroyed
  // torso; a tireless body broken by a mortal wound)?
  function killsAt(target, place, sev) {
    const P = CONFIG.wounds.places[place] || {};
    return (P.dead != null && sev >= P.dead) || (C.tireless(target) && sev >= C.mortalSev());
  }

  // Would a wound of this severity here call for a shock check (a severity-3 wound not already down by itself; a
  // mortal one downs without a check)?
  function needsShock(target, place, sev) {
    if (sev !== 3 || C.tireless(target) || C.isDown(target) || target.status.dead) return false;
    if (C.woundLoad(target) + sev >= C.boxes(target)) return false;
    const P = CONFIG.wounds.places[place] || {};
    return !(P.down != null && sev >= P.down);
  }

  // The chance a wound of this severity here takes the target down: by the boxes, the place (a head wound at its
  // `down`), or a failed shock check (d10 + CON under wounds.shock). A tireless body goes down broken.
  function downChance(target, place, sev) {
    if (!(sev > 0) || target.status.dead) return 0;
    if (C.isDown(target)) return 1;
    if (C.woundLoad(target) + Math.min(3, sev) >= C.boxes(target) || sev >= C.mortalSev()) return 1;
    const P = CONFIG.wounds.places[place] || {};
    if ((P.down != null && sev >= P.down) || (P.dead != null && sev >= P.dead)) return 1;
    if (!needsShock(target, place, sev)) return 0;
    const die = CONFIG.maneuver.die;
    return Math.max(0, Math.min(1, (CONFIG.wounds.shock - C.attr(target, 'CON') - 1) / die));
  }

  // Fire (magic stub): armor stops part of it; every few points left over cost 1 CON,
  // the rest goes to stamina. Burns don't bleed.
  function computeFire(attacker, target, option, flags) {
    const M = CONFIG.magic;
    let mag = option.spell.magnitude;
    if (flags.half) mag = Math.floor(mag / 2);
    // Resisting the element (a mail that shrugs off fire, a frost ward, a golem; `magic` for every spell).
    const gr = spellMult(target, option.spell.element);
    if (gr !== 1) mag = Math.floor(mag * gr);
    const hm = heroMult(attacker, target);
    if (hm !== 1) mag = Math.round(mag * hm);
    const res = Object.assign(blankHit(), { fire: mag });
    let left = mag;
    const el = option.spell.element;
    const share = M.energyMitigation ? M.energyMitigation[el] : M.fireMitigation;
    // Lightning runs straight through metal armor.
    const conducts = el === 'lightning' && target.armor && C.armorInfo(target).metal;
    if (target.armor && target.armor.durability > 0 && !conducts) {
      const stop = Math.round(C.armorInfo(target).effMit.B * (share == null ? M.fireMitigation : share));
      left = Math.max(0, mag - stop);
      res.fireStopped = mag - left;
    }
    // Light and spirit sear the undead; spirit only chills the living (half, to stamina).
    const bane = (M.undeadBane || {})[el];
    if (bane && G.Effects.has(target, 'undead')) left *= bane;
    if (el === 'spirit' && !G.Effects.has(target, 'undead')) {
      res.stamina = C.tireless(target) ? 0 : Math.floor(left / 2);
      return res;
    }
    // Every fireConPer points left burn (a wound); the rest is heat, taken from stamina point for point.
    res.crush = Math.floor(left / M.fireConPer);
    res.stamina = C.tireless(target) ? 0 : left - res.crush;
    res.pts = res.crush;
    res.kind = res.pts > 0 ? 'burn' : null;
    return woundOutcome(target, option, res, null);
  }

  // Life withers the living body: half its magnitude to CON, no armor stops it. The tireless
  // (undead, constructs) have no life to wither.
  function computeLife(attacker, target, option, flags) {
    let mag = option.spell.magnitude;
    if (flags.half) mag = Math.floor(mag / 2);
    mag = Math.floor(mag * spellMult(target, 'life'));
    const res = blankHit();
    if (!C.tireless(target)) res.crush = Math.floor(mag / 2);
    res.pts = res.crush;
    res.kind = res.pts > 0 ? 'wither' : null;
    return woundOutcome(target, option, res, null);
  }

  // Size (monster trait, 1 = a person): a blade's reach into a big body is shallow; its vitals
  // are harder to reach and its wounds bleed less in proportion.
  function sizeOf(c) {
    return (c.traits && c.traits.size) || 1;
  }

  // Spells that don't go through armor by the blow's faces: no hit location (computeHit's early returns).
  function bodyBlow(target, option) {
    if (!option.spell) return true;
    const el = option.spell.element;
    if (spellMult(target, el) === 0) return false;
    if (CONFIG.magic.energyMitigation && CONFIG.magic.energyMitigation[el] != null) return false;
    return el !== 'life';
  }

  // ---- The contest (rules.yaml contest; OVERHAUL.md (git history) step A) ----------------------------------------------
  // One opposed roll decides a blow; its margin (the attacker's total less the defender's) is what the blow does. A
  // blow met by a defence: defenseCheck's roll. A blow nobody defends: the attacker's d10 + strike bonus against a
  // fixed passive number (contest.passive) by what the target can do about it (passiveKey).
  function passiveKey(target, attacker, enc) {
    const why = aimOpen(target, attacker, enc);
    if (!why) return 'ready';
    if (why === 'collapsed' || why === 'down') return 'down';
    if (why === 'prone' || why === 'held') return why;
    return 'unaware';
  }
  function passiveNumber(target, attacker, enc) {
    const P = (CONFIG.contest && CONFIG.contest.passive) || {};
    const v = P[passiveKey(target, attacker, enc)];
    return v != null ? v : P.ready || 0;
  }

  // The margins of a contest as [{ m, p }]: n from defenseNumbers (a defence, opposed; or 'none', the passive number).
  // cond 'fail': given that the blow beat the defence (m ≥ 1); 'hold': given that the defence held (m ≤ 0).
  function marginDist(n, cond) {
    const die = CONFIG.maneuver.die;
    const acc = new Map();
    const add = (m, p) => acc.set(m, (acc.get(m) || 0) + p);
    if (n.passive) for (let a = 1; a <= die; a++) add(a + n.attack - n.bonus, 1 / die);
    else for (let a = 1; a <= die; a++) for (let b = 1; b <= die; b++) add(a + n.attack - (b + n.bonus), 1 / (die * die));
    let out = Array.from(acc, ([m, p]) => ({ m, p }));
    if (cond === 'fail') out = out.filter((x) => x.m >= 1);
    else if (cond === 'hold') out = out.filter((x) => x.m <= 0);
    const tot = out.reduce((s, x) => s + x.p, 0);
    return tot > 0 ? out.map((x) => ({ m: x.m, p: x.p / tot })).sort((x, y) => x.m - y.m) : [];
  }

  // The margins of a blow nobody defends (what the AI, the preview and foresee's `hit` expect of a blow that lands).
  function marginsUndefended(attacker, target, option, enc) {
    return marginDist(defenseNumbers(target, 'none', option.motion, attacker, option, enc));
  }

  // Roll a blow nobody defends: one d10 for the attacker against the passive number.
  async function rollUndefended(enc, attacker, target, option, roller) {
    const n = defenseNumbers(target, 'none', option.motion, attacker, option, enc);
    const r = await rollDie(roller, attacker.id, CONFIG.maneuver.die, `${attacker.name}: ${option.label || 'the blow'}`, `d10 + ${n.attack} against ${target.name}'s ${n.bonus} (${passiveKey(target, attacker, enc)}, not defended)`);
    return r + n.attack - n.bonus;
  }

  // Roll where a blow lands (CONFIG.locations: d100 against the shares). null for a blow that lands on no place.
  async function rollLocation(attacker, target, option, roller) {
    const L = CONFIG.locations;
    if (!L || !bodyBlow(target, option)) return null;
    const r = (await roller({ actorId: attacker.id, sides: 100, count: 1, label: 'Hit location', detail: `d100 on ${target.name}: ` + L.order.map((l) => `${L.names[l] || l} ${Math.round((L.share[l] || 0) * 100)}%`).join(', ') }))[0];
    let acc = 0;
    for (const l of L.order) { acc += Math.round((L.share[l] || 0) * 100); if (r <= acc) return l; }
    return L.order[L.order.length - 1];
  }

  // Carry-through (CONFIG.locations.carry, the user's call): a cut that got through a place in carry.from (bare, or
  // cutting through cloth or leather) carries the slashing beyond a limb's worth into the worst-guarded place beside
  // it, where that place's armor meets it. The place, or null.
  function carryInto(target, h) {
    const K = CONFIG.locations && CONFIG.locations.carry;
    if (!K || !h.location || !(h.cut > K.limb) || !(K.from || []).includes(h.location)) return null;
    return worstBeside(target, h.location, false);
  }
  function carryHit(attacker, target, option, h, into, margin) {
    const K = CONFIG.locations.carry;
    const h2 = computeHit(attacker, target, Object.assign({}, option, { damage: [0, h.cut - K.limb, 0], punch: 0 }), { location: into, carried: true, margin });
    h2.carried = h.cut - K.limb;
    return h2;
  }

  // What a wound does as it lands (wounds.places): an arm wound at `drop` lets go of what is in hand, a leg wound at
  // `fell` knocks the body down, a head wound stuns (at severity 1 CON resists it, as a spell; at 2 no save).
  async function placeEffects(enc, attacker, target, place, sev, roller, parts) {
    const P = CONFIG.wounds.places[place] || {};
    if (!C.isActive(target)) return;
    if (P.drop != null && sev >= P.drop && C.wieldedWeapon(target) && !C.wieldedWeapon(target).natural) {
      const w = dropHeld(target);
      if (w) { spoil(enc, target, null); parts.push(`${target.name}'s hand opens: ${Items.itemName(w)} falls`); }
    }
    if (P.fell != null && sev >= P.fell && !target.status.prone && !G.Effects.has(target, 'flying')) {
      knockDown(enc, target);
      parts.push(`${target.name}'s leg gives: down`);
    }
    if (Array.isArray(P.stun) && sev <= P.stun.length && G.Magic && G.Conditions && !C.tireless(target)) {
      const save = sev < P.stun.length;
      const got = save ? await G.Magic.afflict(enc, attacker, target, 'stunned', { beats: 1 }, roller) : G.Conditions.add(target, 'stunned', { beats: 1, src: attacker ? attacker.id : null });
      if (got !== false && got !== null) parts.push(`${target.name} is stunned`);
    }
  }

  // Apply a hit. flags.margin: the contest's margin when a defence was rolled (else the blow rolls its own against
  // the passive number); flags.location: where it lands (else the aim, else rolled). Returns a short description.
  async function applyHit(enc, chars, attacker, target, option, roller, flags) {
    flags = flags || {};
    const body = bodyBlow(target, option);
    let margin = flags.margin;
    if (margin == null && body) margin = await rollUndefended(enc, attacker, target, option, roller);
    let loc = flags.location || (body && option.aim) || null;
    let found = false;
    if (!loc) {
      loc = await rollLocation(attacker, target, option, roller);
      // A high margin finds the worst-guarded place beside where the blow fell.
      const shift = CONFIG.contest && CONFIG.contest.shift;
      if (loc && shift != null && margin >= shift) {
        const to = worstBeside(target, loc, true);
        if (to && to !== loc) { loc = to; found = true; }
      }
    }
    let h = computeHit(attacker, target, option, Object.assign({}, flags, { location: loc, margin: margin == null ? 0 : margin }));
    const parts = [];
    const placeName = (l) => (CONFIG.locations.names[l] || l).toLowerCase();
    if (h.location) {
      const armor = h.piece ? (G.DATA.ARMOR[h.piece.type] || {}).name || h.piece.type : null;
      const where = `the ${placeName(h.location)}`;
      const what = h.pierce === 'through' ? `through the ${armor.toLowerCase()} at ${where}`
        : h.pierce === 'turned' ? `the ${armor.toLowerCase()} at ${where} turns the point`
        : armor ? `on the ${armor.toLowerCase()} at ${where}` : `on ${where} (bare)`;
      parts.push(`${margin != null ? `by ${margin}${found ? ', into a gap' : ''}: ` : ''}${what}`);
    } else if (margin != null && h.pierce) parts.push(`by ${margin}: ${h.pierce === 'through' ? 'the point goes through' : 'the armor turns the point'}`);
    const into = carryInto(target, h);
    const carried = into ? carryHit(attacker, target, option, h, into, margin) : null;
    if (carried) {
      // The cut leaves a limb's worth where it struck; the rest is the carried wound's.
      h = Object.assign({}, h, { cut: CONFIG.locations.carry.limb });
      h.pts = h.point + h.cut + h.crush;
      woundOutcome(target, option, h, h.location);
    }
    // The blade meets the armor: metal chews an edge, cloth and leather barely touch it, flesh not at all.
    // A turned point takes it worst.
    const piece = h.piece || (h.location ? null : target.armor);
    if (h.armored && piece) wearWeapon(enc, attacker, weaponItem(attacker, option), blowForce(option), h.pierce === 'turned' ? 'deflected' : 'hit', armorMaterial(piece));
    const st = target.status;
    const before0 = { load: C.woundLoad(target), stamina: target.stamina, up: C.isActive(target) };
    const before = enc.onHit ? before0 : null;

    if (h.fire != null && h.fireStopped) parts.push(`armor stops ${h.fireStopped} ${option.spell ? option.spell.element : 'fire'}`);
    if (h.armored && piece) {
      piece.durability = Math.max(0, piece.durability - h.durLoss);
      if (h.mitigated.P + h.mitigated.S + h.mitigated.B > 0) parts.push(`armor stops ${h.mitigated.P}/${h.mitigated.S}/${h.mitigated.B}`);
      if (h.converted) parts.push(`${h.converted} slashing → blunt`);
      if (h.dissipated) parts.push(`the plate spreads ${h.dissipated} of the blow`);
      if (h.cutThrough) parts.push('the blade cuts through');
      if (h.durLoss) parts.push(`armor durability −${h.durLoss}`);
    }
    if (carried) {
      parts.push(`the cut carries ${carried.carried} into the ${placeName(carried.location)}${carried.piece ? '' : ' (bare)'}`);
      if (carried.armored && carried.piece) {
        carried.piece.durability = Math.max(0, carried.piece.durability - carried.durLoss);
        if (carried.mitigated.S + carried.mitigated.B > 0) parts.push(`armor there stops ${carried.mitigated.S}`);
      }
    }

    // The wounds (CONFIG.wounds): where it struck, and where a cut carried. A severity-3 wound that doesn't down the
    // body by itself calls for a shock check (d10 + CON).
    const landed = [];
    const downBefore = C.isDown(target);
    for (const x of [h, carried]) {
      if (!x || !(x.sev > 0)) continue;
      const place = x.location || 'torso';
      // A spell's energy that lands nowhere in particular (a burn, a withering) adds to the one wound of its kind.
      if (!x.location && option.spell) {
        const r = C.harm(target, x.pts, place, x.kind);
        if (r.wound) { landed.push({ place, sev: r.wound.sev }); parts.push(`${x.kind} wound ${r.wound.sev} at the ${placeName(place)}`); }
        continue;
      }
      const shock = needsShock(target, place, x.sev) ? await rollDie(roller, target.id, CONFIG.maneuver.die, `${target.name}: shock`, `d10 + CON ${C.attr(target, 'CON')} against ${CONFIG.wounds.shock}`) : null;
      const r = C.addWound(target, { place, sev: x.sev, kind: x.kind, bleed: x.bleed, pts: x.pts, vital: x.vital }, shock, !downBefore);
      if (!r.wound) continue;
      landed.push({ place, sev: x.sev });
      parts.push(`${x.vital ? 'VITAL ' : ''}${x.kind} wound ${x.sev} at the ${placeName(place)}${x.bleed ? `, bleeding ${x.bleed}` : ''}`);
      if (r.shock) parts.push(`shock ${r.shock.roll} + ${C.attr(target, 'CON')} against ${r.shock.need}: ${r.shock.held ? 'stays up' : 'goes down'}`);
    }
    // Winding (wounds.winding): blunt that broke nothing costs a fixed share of stamina by its severity; heat and a
    // chill take theirs point for point.
    let wind = (h.winding || 0) + (carried ? carried.winding || 0 : 0) + (h.stamina || 0);
    if (wind > 0 && !C.tireless(target)) {
      if (h.armored && C.rank(target, 'living_fortress') && !enc.fortressUsed[target.id]) {
        enc.fortressUsed[target.id] = true;
        parts.push('Living Fortress absorbs the blow');
        wind = 0;
      }
      if (wind > 0) {
        target.stamina = Math.max(0, target.stamina - wind);
        enc.struck[target.id] = (enc.struck[target.id] || 0) + wind;
        parts.push(`${h.winding ? 'winded: ' : ''}${wind} stamina`);
      }
    }
    for (const x of landed) await placeEffects(enc, attacker, target, x.place, x.sev, roller, parts);
    if (option.venom && landed.length && !h.noBleed && C.damageMult(target, 'venom') > 0 && G.Conditions) {
      // The deeper the bite, the more venom: up to `con` a round, never more than the wound's severity.
      G.Conditions.add(target, 'poisoned', { beats: option.venom.beats, mag: Math.min(option.venom.con, h.sev || 1), src: attacker ? attacker.id : null });
      parts.push('poisoned');
    }
    if (option.spell && option.spell.element === 'fire') {
      (enc.burned || (enc.burned = {}))[target.id] = true;
      if (target.status.webbed) { target.status.webbed = 0; parts.push('the webs burn away'); }
    }
    // A blow that hurts wakes the mesmerized and ends a calm.
    const harmed = landed.length > 0 || wind > 0;
    if (harmed && G.Conditions) for (const x of G.Conditions.list(target).slice()) {
      if ((CONFIG.conditions[x.key] || {}).breakOnHarm) { G.Conditions.remove(target, x.key); parts.push(`${CONFIG.conditions[x.key].name.toLowerCase()} no more`); }
    }
    // A charm broken by harm gives the bearer back to their own side at once.
    if (target.charmed && G.Conditions && !G.Conditions.list(target).some((x) => (CONFIG.conditions[x.key] || {}).control)) {
      target.side = target.charmed.side; target.control = target.charmed.control; delete target.charmed;
      parts.push(`${target.name} comes back to themselves`);
    }
    if (passesThrough(attacker, target, option)) parts.push('it passes through');
    if (h.magicImmune) parts.push('the magic washes off it');
    if (!parts.length) parts.push('no effect');
    const wasOut = !C.isActive(target);
    C.updateCondition(target);
    let tail = '';
    if (st.dead) tail = ` ${target.name} is DEAD.`;
    else if (!C.isActive(target) && !wasOut) tail = ` ${target.name} ${downWord(target)}.`;
    else if (!C.isActive(target) && before0.up) tail = ` ${target.name} ${downWord(target)}.`;
    // Impact: a hard blow throws its target back.
    if (harmed && CONFIG.impact) {
      const landedF = h.blunt + h.crush + (h.point + h.cut) / 2;
      const back = Math.min(CONFIG.impact.knockbackMax, Math.floor(landedF / CONFIG.impact.knockbackPer / sizeOf(target)));
      if (back > 0 && !option.spell && !st.dead && attacker !== target && enc.pos[attacker.id] && enc.pos[target.id] && G.Magic) {
        await G.Magic.push(enc, chars, target, enc.pos[attacker.id], back, roller);
      }
    }
    // An enchanted blade that drinks (enchantments.yaml drain): the wielder takes back a share of the stamina the
    // blow took, and mends a share of the severity it dealt.
    const blade = option.weaponId && attacker.weapons ? attacker.weapons.find((w) => w.id === option.weaponId) : null;
    const drain = blade && (Items.enchantsOf(blade).find((e) => e.drain) || {}).drain;
    if (drain && before0) {
      const took = { sev: C.woundLoad(target) - before0.load, stamina: Math.max(0, before0.stamina - target.stamina) };
      const stm = Math.round(took.stamina * (drain.stamina || 0));
      const heal = Math.round(took.sev * (drain.wounds || 0));
      const gotSt = Math.min(stm, C.maxStamina(attacker) - attacker.stamina);
      if (gotSt > 0) attacker.stamina += gotSt;
      const healed = heal > 0 ? C.mendWounds(attacker, 1, heal) : 0;
      if (gotSt > 0 || healed) tail += ` ${Items.itemName(blade)} drinks: ${attacker.name} ${[gotSt ? `+${gotSt} stamina` : null, healed ? `wounds ${healed} better` : null].filter(Boolean).join(', ')}.`;
    }
    // Sims attach enc.onHit to credit harm and knockdowns to whoever dealt them (sim/metrics.js reads the option and
    // location too, the margin, the way a point met the armor, a vital wound, and the severity dealt). Unset in play: nothing is built.
    if (before) enc.onHit({ attacker, target, option, location: h.location || null, margin: margin == null ? null : margin, way: h.pierce || null, vital: !!h.vital, sev: C.woundLoad(target) - before.load, stamina: Math.max(0, before.stamina - target.stamina), downed: before.up && !C.isActive(target), spell: !!option.spell });
    // Pinning Shot: an arrow in the legs that draws blood roots them.
    if (option.ranged && attacker && C.rank(attacker, 'pinning_shot') && h.location === 'legs' && C.isActive(target) && C.woundLoad(target) > before0.load && G.Conditions) {
      G.Conditions.add(target, 'rooted', { beats: 2, src: attacker.id });
      log(enc, `The arrow pins ${target.name} where they stand.`, 'hit');
    }
    return { text: `${h.P}/${h.S}/${h.B} P/S/B → ${parts.join(', ')}.${tail}`, hit: h };
  }

  // Deceiving and reading in a fight: Deception and Anticipation, + gear's feint and readAttack.
  function feintScore(c) {
    return C.skill(c, 'deception') + G.Effects.sum(c, 'feint');
  }
  function readScore(c) {
    return C.skill(c, 'anticipation') + G.Effects.sum(c, 'readAttack');
  }

  // ---- Checks ------------------------------------------------------------
  const half = (n) => Math.floor((n - 5) / 2);

  // Numbers for a defense; shared by the check and the AI's odds.
  //   block: d10 + Shield Training ≥ the shield's target number.
  //   parry, dodge (CONFIG.defense.opposed): directly opposed. Defender d10 + Training +
  //   ⌊(DEX + SPD)/4⌋ (armor-reduced) against attacker d10 + ⌊(STR + SPD)/4⌋ + the motion's
  //   penalty (+ for a parry, how much heavier the attacking weapon is). Ties go to the defender.
  //   Off-hand parry: a parry with the off-hand dagger (+offhandBonus), against thrusts only.
  // What a read of `t` says: their real commitments this round (feints seen through), or, on a
  // misread, something they aren't doing. `seed` picks the false one.
  function intentNote(enc, chars, t, truth, seed) {
    const pending = enc.decls.filter((d) => d.actor === t.id && !d.done && !d.used);
    const say = (d) => describeBare(enc, chars, d, t.id).text.replace(t.name + ': ', '').replace(/ \[\d+ AP\]$/, '');
    if (truth) return pending.length ? `they mean to ${pending.map(say).join(', then ')}.` : 'they are holding back, waiting for an opening.';
    const real = new Set(pending.filter((d) => d.type === 'strike').map((d) => d.option.label));
    const opts = C.attackOptions(t).filter((o) => !real.has(o.label));
    const fakes = opts.map((o) => `${o.label.toLowerCase()} at the nearest foe`).concat(['ready a parry', 'fall back', 'rush in close']);
    return `they mean to ${fakes[seed % fakes.length]}.`;
  }

  // Reading and bait: +read to the one who reads the other's intent (−read on a misread);
  // baited defends worse.
  function intentMods(defender, attacker) {
    const out = { def: 0, atk: 0 };
    if (!G.Conditions) return out;
    const bonus = CONFIG.social ? CONFIG.social.readBonus : 2;
    // +bonus for a true read, −bonus for a misread, 0 for none.
    const reads = (x, y) => {
      const k = G.Conditions.list(x).find((q) => { const D = CONFIG.conditions[q.key] || {}; return D.read && (D.all || (y && q.vs === y.id)); });
      return !k ? 0 : k.truth === false ? -bonus : bonus;
    };
    if (attacker) out.def += reads(defender, attacker);
    if (attacker) out.atk += reads(attacker, defender);
    out.def += G.Conditions.list(defender).reduce((t, k) => t + ((CONFIG.conditions[k.key] || {}).defense || 0), 0);
    return out;
  }

  // R6 (PLAN-tuning.md (git history); rules.yaml locations.aim.guarded): can the one meeting this blow still move to cover a small
  // target? Not if prone, down or collapsed, held or pinned, caught off guard (the surprised side before its first
  // action), or not seeing the blow. Too far ahead to react is the other case, and needs no test here: a defender who
  // can't react puts up no defence, so no aim penalty is paid at all.
  // aimOpen says why not (a word for the panel), or null when they can.
  function aimOpen(defender, attacker, enc) {
    if (!defender || !defender.status) return null;
    if (!C.isActive(defender)) return C.collapsed && C.collapsed(defender) ? 'collapsed' : 'down';
    if (defender.status.prone) return 'prone';
    if (C.isHeld(defender) || C.isPinned(defender)) return 'held';
    if (attacker && G.Effects.has(attacker, 'unseen')) return 'unseen';
    const sp = enc && enc.surprise;
    if (sp && defender.side === sp.side && !(enc.decls || []).some((d) => d.actor === defender.id && !d.reaction)) return 'caught off guard';
    return null;
  }
  function aimGuarded(defender, attacker, enc) {
    return !!defender && !aimOpen(defender, attacker, enc);
  }

  // What aiming a blow at a location costs it against a defence (CONFIG.locations.aim): `guarded` against a defender
  // who can still react (aimGuarded), `penalty` against one who can't; a thrust `thrustLess` less either way.
  function aimPenalty(option, loc, guarded) {
    const A = CONFIG.locations && CONFIG.locations.aim;
    if (!A || !loc) return 0;
    const table = guarded && A.guarded ? A.guarded : A.penalty;
    return Math.max(0, (table[loc] || 0) - (option && option.motion === 'thrust' ? A.thrustLess || 0 : 0));
  }

  // kind 'none': a blow nobody defends (rules.yaml contest.passive): the passive number stands for the defender's roll.
  function defenseNumbers(defender, kind, motion, attacker, atkOption, enc) {
    const r = defenseNumbersBase(defender, kind, motion, attacker, atkOption, enc);
    const m = intentMods(defender, attacker);
    m.def -= flanked(enc, defender, attacker); // step B: a foe on the far side
    const aim = atkOption && atkOption.aim;
    if (aim) {
      // The AI weighs a blow it hasn't thrown with its own guess (atkOption.aimGuarded); a real defence reads the body.
      // A blow nobody defends pays the aim as against one who can't cover it.
      const guarded = kind === 'none' ? false : atkOption.aimGuarded != null ? atkOption.aimGuarded : aimGuarded(defender, attacker, enc);
      if (!(atkOption.ranged && attacker && C.rank(attacker, 'deadeye'))) m.atk -= aimPenalty(atkOption, aim, guarded);
      const S = CONFIG.locations.aim.shield;
      if (kind === 'block' && S && (S.covers || []).includes(aim)) m.def += S.block || 0;
    }
    // Gear that guides the blow (effects.hit); a blow from someone unseen is hard to meet.
    if (attacker) m.atk += G.Effects.sum(attacker, 'hit') + (G.Effects.has(attacker, 'unseen') ? 2 : 0);
    // A spent blow (R2) is easier to meet.
    if (atkOption && atkOption.spent && CONFIG.stamina && CONFIG.stamina.spent) m.atk -= CONFIG.stamina.spent.attack || 0;
    r.bonus += m.def;
    if (r.opposed) r.attack += m.atk;
    else r.tn += m.atk;
    return r;
  }

  // The blow's side of the contest from its motion and its mode (CONFIG.blowModes: a quick blow is harder to meet).
  function motionPen(motion, option) {
    const M = C.modeOf(option);
    return (CONFIG.defense.motionPenalty[motion] || 0) + ((M && M.attack) || 0);
  }

  function defenseNumbersBase(defender, kind, motion, attacker, atkOption, enc) {
    const D = CONFIG.defense;
    const strikeBonus = () => (attacker ? Math.floor((C.attr(attacker, 'STR') + C.combatAttr(attacker, 'SPD')) / 4) : D.typicalAttacker);
    if (kind === 'none') return { bonus: passiveNumber(defender, attacker, enc), attack: strikeBonus() + motionPen(motion, atkOption), opposed: true, passive: true };
    if (kind === 'block' && D.block.opposed) {
      // Contested: d10 + Shield Training + the shield's size + ⌊(STR + DEX)/4⌋ (bracing) against the blow.
      const size = defender.shield && D.block.bySize ? D.block.bySize[defender.shield.size] || 0 : 0;
      const bonus = G.Effects.sum(defender, 'block') + size + Math.floor((C.attr(defender, 'STR') + C.combatAttr(defender, 'DEX')) / 4) + skillEdge(defender, attacker, 'block', atkOption);
      return { bonus, attack: strikeBonus() + motionPen(motion, atkOption), opposed: true };
    }
    if (kind === 'block') {
      let tn = D.block.tn;
      const bySize = D.block.tnBySize;
      if (bySize && defender.shield && bySize[defender.shield.size] != null) tn = bySize[defender.shield.size];
      return { bonus: G.Effects.sum(defender, 'block'), tn };
    }
    const parry = kind === 'parry' || kind === 'offParry';
    if (D.opposed) {
      const agile = Math.floor((C.combatAttr(defender, 'DEX') + C.combatAttr(defender, 'SPD')) / 4);
      let bonus = agile + (parry ? G.Effects.sum(defender, 'parry') : G.Effects.sum(defender, 'dodge') + (D.dodgeBonus || 0));
      if (kind === 'offParry') bonus += D.offhandBonus || 0;
      // The dodge pays the armor's weight again (CONFIG.defense.dodgeArmor).
      if (kind === 'dodge' && D.dodgeArmor) {
        const ai = C.armorInfo(defender);
        bonus -= Math.round((ai.spd + ai.dex) * D.dodgeArmor);
      }
      // A leg wound (wounds.places.legs.dodge).
      if (kind === 'dodge') bonus -= C.woundEffect(defender, 'legs', 'dodge');
      let atk = motionPen(motion, atkOption);
      bonus += skillEdge(defender, attacker, kind, atkOption);
      if (parry && D.leverage) {
        // A parry meets the blow with the parrying weapon's weight: nearer a shield the more it outweighs the blow.
        bonus += leverage(defender, kind, atkOption);
        atk += strikeBonus();
      } else if (parry && D.parryForce) {
        // A parry meets the blow's force with the parrying weapon's own (its best blow in my hands).
        if (atkOption && atkOption.damage) {
          const f = blowForce(atkOption), mine = parryForce(defender, kind);
          atk += Math.floor(Math.max(0, f - mine / 2) / D.parryForce.per) + (D.parryForce.over ? Math.floor(Math.max(0, f - mine) / D.parryForce.over) : 0);
          if (attacker) atk += Math.floor(C.combatAttr(attacker, 'SPD') / 4); // the quickness of the blow
        } else atk += D.typicalAttacker;
      } else {
        atk += strikeBonus();
        if (parry && atkOption && atkOption.weaponType) {
          const order = CONFIG.weightOrder;
          const theirs = order.indexOf(Items.weaponStats(atkOption.weaponType).weight);
          const mine = parryingWeapon(defender, kind);
          const gap = theirs - (mine ? order.indexOf(Items.weaponStats(mine).weight) : 0);
          atk += Math.max(0, gap);
        }
      }
      return { bonus, attack: atk, opposed: true };
    }
    let bonus = 0, tn = D[parry ? 'parry' : kind].tn;
    if (parry) {
      bonus = G.Effects.sum(defender, 'parry') + half(C.combatAttr(defender, 'DEX'));
      tn += motionPen(motion, atkOption);
    } else {
      bonus = G.Effects.sum(defender, 'dodge') + half(C.combatAttr(defender, 'SPD')) - C.armorInfo(defender).dex;
      tn += motionPen(motion, atkOption);
    }
    return { bonus, tn };
  }

  // CONFIG.defense.leverage: what the parrying weapon's weight adds to a parry of this blow (0 for an equal weapon,
  // nearing +max as it outweighs the blow, −max as it is outweighed). Against a blow whose force can't be seen, 0.
  function leverage(defender, kind, atkOption) {
    const K = CONFIG.defense.leverage;
    const mine = parryForce(defender, kind), f = blowForce(atkOption);
    if (!(f > 0)) return 0;
    const x = Math.log2(Math.max(mine, 0.5) / f);
    return Math.round(K.max * x / (1 + Math.abs(x)));
  }

  // CONFIG.skills.defense: the share of (the defender's skill in this defence − the attacker's with the blow) that
  // adds to it (0 against an attacker not known).
  function skillEdge(defender, attacker, kind, atkOption) {
    const K = CONFIG.skills && CONFIG.skills.defense;
    if (!K || !attacker) return 0;
    const share = K[kind === 'offParry' ? 'parry' : kind || 'parry'] || 0;
    return Math.round(share * (C.defenseSkill(defender, kind || 'parry') - C.attackSkill(attacker, atkOption)));
  }

  // A blow's force: its expected damage, all kinds together.
  function blowForce(o) {
    return o && o.damage ? o.damage[0] + o.damage[1] + o.damage[2] : 0;
  }

  // The force a parrying weapon can meet a blow with: its best plain blow in this wielder's hands.
  function parryForce(c, kind) {
    const w = parryingWeapon(c, kind);
    if (!w) return 0;
    let best = 0;
    // A parry is met with a plain blow's force (not a Quick or Powerful one).
    for (const o of C.attackOptions(c)) if (o.weaponId === w.id && !o.unarmed && (!o.mode || o.mode === 'normal')) best = Math.max(best, blowForce(o));
    return best;
  }

  // CONFIG.defense.parryCarry: the share of a parried blow that still lands (0 for a thrust, or a blow the
  // parrying weapon can meet in full).
  function parryCarryShare(defender, kind, option) {
    const K = CONFIG.defense.parryCarry;
    if (!K || !option || !option.damage || option.ranged || option.spell || !(K.motions || []).includes(option.motion)) return 0;
    const f = blowForce(option), mine = parryForce(defender, kind);
    return f > mine ? Math.min(1, K.share * (f - mine) / f) : 0;
  }

  // The weapon a parry is made with.
  function parryingWeapon(c, kind) {
    return kind === 'offParry' ? C.offhandWeapon(c) : C.wieldedWeapon(c);
  }

  // Chance a defense succeeds (the attacker's numbers when known).
  function defenseOdds(defender, kind, motion, attacker, atkOption, extra, enc) {
    const n = defenseNumbers(defender, kind, motion, attacker, atkOption, enc);
    n.bonus += extra || 0;
    if (n.opposed) return opposedOdds(n.bonus, n.attack, 0);
    const die = CONFIG.defense.die;
    return Math.max(0, Math.min(1, (die - (n.tn - n.bonus) + 1) / die));
  }

  async function defenseCheck(enc, chars, defender, kind, atkDecl, roller, extra) {
    const D = CONFIG.defense;
    const motion = atkDecl.type === 'strike' ? atkDecl.option.motion : 'maneuver';
    const attacker = chars[atkDecl.actor];
    const n = defenseNumbers(defender, kind, motion, attacker, atkDecl.type === 'strike' ? atkDecl.option : null, enc);
    n.bonus += extra || 0;
    const name = ACTIONS[kind].name;
    if (n.opposed) {
      const o = await opposed(roller, defender, n.bonus, name, attacker, n.attack, 'Press the attack');
      // margin: the attacker's (their total less the defender's), which the blow carries if it lands.
      return { ok: o.margin >= 0, roll: o.a - n.bonus, total: o.a, tn: o.b, margin: -o.margin };
    }
    const label = `${name}: d10 + ${n.bonus} ≥ ${n.tn}`;
    const r = await rollDie(roller, defender.id, D.die, `${defender.name}: ${name}`, label);
    return { ok: r + n.bonus >= n.tn, roll: r, total: r + n.bonus, tn: n.tn };
  }

  async function opposed(roller, a, aBonus, aLabel, b, bBonus, bLabel) {
    const ra = await rollDie(roller, a.id, CONFIG.maneuver.die, `${a.name}: ${aLabel}`, `d10 + ${aBonus}`);
    const rb = await rollDie(roller, b.id, CONFIG.maneuver.die, `${b.name}: ${bLabel}`, `d10 + ${bBonus}`);
    return { a: ra + aBonus, b: rb + bBonus, margin: ra + aBonus - (rb + bBonus) };
  }

  function stability(c) {
    const M = CONFIG.maneuver;
    return Math.floor(C.attr(c, 'STR') / 2) + C.skill(c, 'athletics') + (M.armorStability[c.armor ? c.armor.type : 'none'] || 0) + (C.rank(c, 'iron_stance') ? M.ironStanceBonus : 0);
  }

  // Chance that an opposed d10 roll wins by at least `margin`.
  function opposedOdds(aBonus, bBonus, margin) {
    const die = CONFIG.maneuver.die;
    let wins = 0;
    for (let a = 1; a <= die; a++) for (let b = 1; b <= die; b++) if (a + aBonus - (b + bBonus) >= margin) wins++;
    return wins / (die * die);
  }

  function knockdownOdds(atk, tgt, featBonus, margin) {
    return opposedOdds(Math.floor(C.attr(atk, 'STR') / 2) + C.skill(atk, 'athletics') + featBonus, stability(tgt), margin);
  }

  function shoveOdds(a, t) {
    const w = C.wieldedWeapon(a);
    const aB = Math.floor(C.attr(a, 'STR') / 2) + C.skill(a, 'athletics') + (w && WEAPONS[w.type].hands === 2 ? CONFIG.shove.twoHandBonus : 0);
    return opposedOdds(aB, stability(t), 1);
  }

  async function knockdownCheck(roller, atk, tgt, featBonus, label) {
    const aB = Math.floor(C.attr(atk, 'STR') / 2) + C.skill(atk, 'athletics') + featBonus;
    return opposed(roller, atk, aB, label, tgt, stability(tgt), 'Keep footing');
  }

  // ---- Grappling ladder -----------------------------------------------------
  // One link on each fighter (Character.grapple): { partner, level: clinch | hold | pin, role: mutual | holder | held }.
  // Only setGrapple writes it, to both at once, so the two sides always agree.
  const linkOf = (c) => C.grapple(c);

  // Set the grapple between a and b. level: null (free), 'clinch', 'hold' or 'pin'; for a hold
  // or pin, a is the holder.
  function setGrapple(chars, a, b, level) {
    for (const c of [a, b]) {
      const L = linkOf(c);
      if (L && ![a.id, b.id].includes(L.partner)) clearGrapple(chars, c);
    }
    a.status.grapple = level ? { partner: b.id, level, role: level === 'clinch' ? 'mutual' : 'holder' } : null;
    b.status.grapple = level ? { partner: a.id, level, role: level === 'clinch' ? 'mutual' : 'held' } : null;
  }

  function clearGrapple(chars, c) {
    const L = linkOf(c);
    const p = L && chars[L.partner];
    if (p && linkOf(p) && linkOf(p).partner === c.id) p.status.grapple = null;
    c.status.grapple = null;
  }
  const releaseGrapples = clearGrapple;

  // d10 + this for clinching, grappling, pinning and throwing.
  function grappleScore(c) {
    // grip: a giant's hand closes around a man (monster trait).
    return Math.floor(C.attr(c, 'STR') / 2) + G.Effects.sum(c, 'grip') + C.skill(c, 'athletics');
  }

  // d10 + this for breaking a clinch, hold or pin.
  function breakScore(c) {
    return Math.floor(Math.max(C.attr(c, 'STR'), C.combatAttr(c, 'DEX')) / 2) + (C.rank(c, 'escape_artist') ? CONFIG.maneuver.escapeArtistBonus : 0) + slippery(c);
  }

  // Monster trait: slick-skinned creatures (bogfolk) are hard to get a grip on.
  function slippery(c) {
    return G.Effects.sum(c, 'slippery');
  }

  // Allies next to the target add to the attacker's grapple rolls.
  function dogpileBonus(enc, chars, a, t) {
    const D = CONFIG.grappling.dogpile;
    const allies = enc.ids.filter((o) => o !== a.id && o !== t.id && chars[o].side === a.side && C.isActive(chars[o]) && dist(enc.pos[o], enc.pos[t.id]) <= 1).length;
    return allies * (C.rank(a, 'dogpile') ? D.withFeat : D.perAlly);
  }

  // Armor is easy to grab (option 4).
  function handles(t) {
    return (CONFIG.grappling.handles || {})[C.armorInfo(t).type] || 0;
  }

  // Footing against throws: armor weight and Iron Stance (the same as against trips).
  function footing(t) {
    const M = CONFIG.maneuver;
    return (M.armorStability[t.armor ? t.armor.type : 'none'] || 0) + (C.rank(t, 'iron_stance') ? M.ironStanceBonus : 0);
  }

  // Resolve one rung of the ladder. Preconditions are rechecked: the grapple may have changed
  // earlier in the pass.
  async function resolveGrapple(enc, chars, d, roller) {
    const a = chars[d.actor];
    const t = chars[d.target];
    const G2 = CONFIG.grappling;
    const big = G2.bigMargin;
    const L = linkOf(a);
    const withT = L && L.partner === t.id;
    const fizzle = (why) => log(enc, `${a.name}'s ${ACTIONS[d.type].name.toLowerCase()} fails (${why}).`, 'fizzle');
    const show = (o) => `(${o.a} vs ${o.b})`;
    if (d.type === 'clinch') {
      if (L || linkOf(t)) return fizzle('someone is already tangled up');
      const o = await opposed(roller, a, grappleScore(a) + dogpileBonus(enc, chars, a, t), 'Clinch', t, grappleScore(t) + slippery(t), 'Keep clear');
      if (o.margin >= big) { setGrapple(chars, a, t, 'hold'); spoil(enc, t, 'grappled'); return log(enc, `${a.name} closes and seizes ${t.name} in a hold ${show(o)}.`, 'hit'); }
      if (o.margin > 0) { setGrapple(chars, a, t, 'clinch'); spoil(enc, t, 'clinched'); spoil(enc, a, null); return log(enc, `${a.name} clinches with ${t.name} ${show(o)}.`, 'hit'); }
      return log(enc, `${t.name} keeps ${a.name} off ${show(o)}.`, 'fail');
    }
    if (!withT) return fizzle(`not grappling ${t.name}`);
    if (d.type === 'grapple') {
      if (L.level !== 'clinch') return fizzle('not in a clinch');
      const o = await opposed(roller, a, grappleScore(a) + handles(t) + dogpileBonus(enc, chars, a, t), 'Grapple', t, grappleScore(t) + slippery(t), 'Resist');
      if (o.margin >= big) { setGrapple(chars, a, t, 'pin'); return log(enc, `${a.name} drives ${t.name} down into a pin ${show(o)}.`, 'hit'); }
      if (o.margin > 0) { setGrapple(chars, a, t, 'hold'); return log(enc, `${a.name} takes hold of ${t.name} ${show(o)}.`, 'hit'); }
      if (o.margin <= -big) { setGrapple(chars, t, a, 'hold'); spoil(enc, a, 'grappled'); return log(enc, `${t.name} reverses and holds ${a.name} ${show(o)}.`, 'hit'); }
      return log(enc, `${a.name} can't get a hold on ${t.name} ${show(o)}.`, 'fail');
    }
    if (d.type === 'pin') {
      if (L.role !== 'holder' || L.level !== 'hold') return fizzle('not holding them');
      const o = await opposed(roller, a, grappleScore(a) + handles(t) + (C.rank(a, 'pin') ? G2.pinBonus : 0) + dogpileBonus(enc, chars, a, t), 'Pin', t, breakScore(t), 'Resist');
      if (o.margin > 0) { setGrapple(chars, a, t, 'pin'); log(enc, `${a.name} pins ${t.name} ${show(o)}.`, 'hit'); return jointLock(enc, a, t); }
      if (o.margin <= -big) { setGrapple(chars, a, t, 'clinch'); return log(enc, `${t.name} twists out of the hold into a clinch ${show(o)}.`, 'defend'); }
      return log(enc, `${a.name} can't pin ${t.name} ${show(o)}.`, 'fail');
    }
    if (d.type === 'throw') {
      if (!(L.role === 'holder' || (L.level === 'clinch' && C.rank(a, 'takedown')))) return fizzle('no grip to throw from');
      const o = await opposed(roller, a, grappleScore(a), 'Throw', t, grappleScore(t) + footing(t), 'Keep footing');
      if (o.margin <= 0) return log(enc, `${t.name} keeps their feet against ${a.name}'s throw ${show(o)}.`, 'fail');
      setGrapple(chars, a, t, null);
      // Land a square beyond, away from the thrower, if there is room.
      const from = enc.pos[a.id], at = enc.pos[t.id];
      const nx = at.x + Math.sign(at.x - from.x), ny = at.y + Math.sign(at.y - from.y);
      const free = (G.Terrain ? G.Terrain.passable(enc, nx, ny) : nx >= 0 && ny >= 0 && nx < enc.grid.w && ny < enc.grid.h) && !enc.ids.some((id) => id !== t.id && C.isActive(chars[id]) && enc.pos[id].x === nx && enc.pos[id].y === ny);
      if (free) { enc.pos[t.id] = { x: nx, y: ny }; if (G.Terrain && enc.tiles) await G.Terrain.enter(enc, chars, t, nx, ny, roller, (x) => log(enc, x, 'hit'), 'driven'); }
      knockDown(enc, t);
      log(enc, `${a.name} throws ${t.name} to the ground ${show(o)}.`, 'hit');
      if (o.margin >= big) {
        const slam = { kind: 'strike', motion: 'swing', damage: [0, 0, Math.max(0, G2.throwDamage + C.strBonus(a))], label: 'Throw' };
        const r = await applyHit(enc, chars, a, t, slam, roller, { margin: o.margin });
        log(enc, `The fall jars ${t.name}: ${r.text}`, 'hit');
      }
      return;
    }
    if (d.type === 'break') {
      // Iron Grip: a holder who can still react, and puts a few ticks on their clock, is not broken out of a hold or a pin.
      if (L.level !== 'clinch' && C.rank(t, 'iron_grip') && canReact(enc, rosters.get(enc) || { [t.id]: t }, t.id)) {
        pushClock(enc, t.id, C.actionCost(t, 'release').ticks);
        log(enc, `${t.name}'s grip does not give: ${a.name} stays held.`, 'defend');
        return jointLock(enc, t, a);
      }
      const holderBonus = L.level === 'pin' && C.rank(t, 'pin') ? G2.pinBonus : 0;
      const o = await opposed(roller, a, breakScore(a), 'Break free', t, grappleScore(t) + holderBonus, 'Hold on');
      if (o.margin <= 0) { log(enc, `${a.name} can't break ${t.name}'s grip ${show(o)}.`, 'fail'); return L.level !== 'clinch' ? jointLock(enc, t, a) : undefined; }
      if (L.level === 'clinch') { setGrapple(chars, a, t, null); return log(enc, `${a.name} breaks the clinch with ${t.name} ${show(o)}.`, 'defend'); }
      if (L.level === 'hold') {
        if (o.margin >= big) { setGrapple(chars, a, t, 'hold'); spoil(enc, t, 'grappled'); return log(enc, `${a.name} reverses ${t.name}'s hold ${show(o)}.`, 'defend'); }
        setGrapple(chars, a, t, 'clinch');
        return log(enc, `${a.name} works out of the hold into a clinch ${show(o)}.`, 'defend');
      }
      // Pinned.
      if (o.margin >= big) { setGrapple(chars, a, t, 'clinch'); return log(enc, `${a.name} bursts out of the pin into a clinch ${show(o)}.`, 'defend'); }
      setGrapple(chars, t, a, 'hold');
      return log(enc, `${a.name} gets out from under the pin; still held ${show(o)}.`, 'defend');
    }
  }

  // Joint Lock: a hold or pin that holds wrenches a joint (CONFIG.grappling.jointLock: the place and points of harm).
  function jointLock(enc, holder, held) {
    if (!C.rank(holder, 'joint_lock') || !C.isActive(holder)) return;
    const J = CONFIG.grappling.jointLock;
    C.harm(held, J.points, J.place, 'wrench');
    C.updateCondition(held);
    log(enc, `${holder.name} wrenches ${held.name}'s ${(CONFIG.locations.names[J.place] || J.place).toLowerCase()} (${J.points} harm).`, 'hit');
  }

  // Grapples come apart when the fighters are no longer adjacent or one goes down; a clinch
  // also breaks when either is knocked prone.
  function settleGrapples(enc, chars) {
    for (const id of enc.ids) {
      const c = chars[id];
      const L = linkOf(c);
      if (!L) continue;
      const p = chars[L.partner];
      if (!p || !C.isActive(c) || !C.isActive(p) || dist(enc.pos[id], enc.pos[p.id]) > 1 || (L.level === 'clinch' && (c.status.prone || p.status.prone))) clearGrapple(chars, c);
    }
  }

  // ---- Resolution --------------------------------------------------------
  // Resolve everything that lands this pass, then start the next pass or end the round.
  // Pays an action's stamina: true, or 'spent' when the fighter couldn't pay and took it spent (R2,
  // CONFIG.stamina.spent: stamina down to 1 at most, the action weaker), or false when it fails.
  function payStamina(enc, c, cost) {
    if (!cost || C.tireless(c)) return true;
    if (isSpent(c, cost)) {
      log(enc, `${c.name} acts spent (needs ${cost} stamina, has ${c.stamina}).`, 'fail');
      c.stamina = Math.min(c.stamina, 1);
      C.updateCondition(c);
      return 'spent';
    }
    const ok = canPay(c, cost);
    if (!ok) {
      log(enc, `${c.name} is too exhausted (needs ${cost} stamina, has ${c.stamina}); the action fails.`, 'fizzle');
      return false;
    }
    c.stamina -= cost;
    C.updateCondition(c);
    return true;
  }

  // The roll penalty a defence taken spent carries (R2).
  function spentDefense(paid) {
    return paid === 'spent' ? CONFIG.stamina.spent.defense || 0 : 0;
  }

  function canPay(c, cost) {
    if (!cost || C.tireless(c)) return true;
    return CONFIG.exertionCanKnockOut ? c.stamina >= cost : c.stamina > cost;
  }

  // An action this fighter can't pay for but may take spent (R2): any living fighter with stamina left.
  function isSpent(c, cost) {
    return !!(CONFIG.stamina && CONFIG.stamina.spent) && !canPay(c, cost) && c.stamina > 0;
  }

  // R8 (CONFIG.sweep): can this blow sweep on? A weapon's swung edge or head, not already a sweep.
  function sweeps(o) {
    const S = CONFIG.sweep;
    return !!(S && o && !o.sweep && !o.unarmed && !o.natural && !o.spell && !o.ranged && o.weaponId && (S.motions || []).includes(o.motion) && (o.face === 'edge' || o.face === 'head'));
  }
  // The foe a sweep would carry into from `t`: within the blow's reach of the attacker and a square from `t`, standing;
  // the nearest the attacker first, then the one with least stamina. pos: where everyone stood as the blow was made.
  function sweepTarget(enc, chars, a, t, o, pos) {
    pos = pos || enc.pos;
    if (!sweeps(o) || !pos[a.id] || !pos[t.id]) return null;
    let best = null;
    for (const id of enc.ids) {
      const b = chars[id];
      if (!b || id === t.id || id === a.id || b.side === a.side || !C.isActive(b) || !pos[id]) continue;
      const d = dist(pos[a.id], pos[id]);
      if (d > (o.maxRange || 1) || d < (o.minRange || 1) || dist(pos[t.id], pos[id]) > 1) continue;
      if (!best || d < best.d || (d === best.d && b.stamina < best.b.stamina)) best = { b, d };
    }
    return best ? best.b : null;
  }
  // The share of a blow's force a sweep carries (heavy for two-handed and Powerful blows).
  function sweepForce(o) {
    const S = CONFIG.sweep;
    return S ? (o.motion === 'twoHanded' || o.mode === 'power' ? S.heavy : S.force) : 0;
  }
  async function sweepOn(enc, chars, a, t, d, io, pos, how) {
    if (!sweeps(d.option) || !C.isActive(a)) return;
    const b = sweepTarget(enc, chars, a, t, d.option, pos);
    if (!b) return;
    const f = sweepForce(d.option);
    const o = Object.assign({}, d.option, { sweep: true, exposes: false, label: `${d.option.label} (sweep)`, damage: d.option.damage.map((x) => Math.floor(x * f)), punch: (d.option.punch || 0) * f });
    if (!o.damage.some((x) => x > 0)) return;
    log(enc, `${a.name}'s ${d.option.label} ${how} ${t.name} into ${b.name}.`, 'hit');
    await resolveAction(enc, chars, { actor: a.id, target: b.id, type: 'strike', option: o, stamina: 0, ap: 0 }, io, pos);
  }

  // Resolve one action now. pos: where everyone stands as it is made (an opportunity strike sees
  // the mover still in the square they are leaving).
  async function resolveAction(enc, chars, d, io, pos) {
    const roller = io && io.roller;
    const posAtStart = pos || enc.pos;
    const a = chars[d.actor];
    const t = d.target ? chars[d.target] : null;

    if (ATTACK_TYPES.includes(d.type)) {
      if (!t) return;
      if (!d.targetWasDown && !C.isActive(t)) {
        log(enc, `${t.name} is already down.`, 'fizzle');
        if (d.type === 'strike') await sweepOn(enc, chars, a, t, d, io, posAtStart, 'passes over');
        return;
      }
      let band = { minRange: 1, maxRange: CONFIG.range.maneuverMax };
      if (d.type === 'strike') band = d.option;
      if (d.type === 'shove') band = { minRange: 1, maxRange: shoveReach(a) };
      if (d.type === 'trip' && hookWeapon(a)) band = { minRange: 1, maxRange: Math.max(CONFIG.range.maneuverMax, Items.longestReach(WEAPONS[C.wieldedWeapon(a).type])) };
      const distance = dist(posAtStart[d.actor], posAtStart[d.target]);
      const label = d.type === 'strike' ? d.option.label : d.type;
      if (distance > (band.maxRange != null ? band.maxRange : band.reach)) {
        log(enc, `${t.name} is out of reach.`, 'fizzle');
        return;
      }
      if (distance < (band.minRange || 1)) {
        log(enc, `${t.name} is too close.`, 'fizzle');
        return;
      }
      const inHand = d.option && (d.option.offhand ? (C.offhandWeapon(a) || {}).id === d.option.weaponId : a.wield === d.option.weaponId);
      if (d.type === 'strike' && d.option.weaponId && !d.option.natural && (!inHand || a.status.dropped.includes(d.option.weaponId))) {
        log(enc, `${a.name} no longer holds that weapon.`, 'fizzle');
        return;
      }
      if (d.type === 'strike' && d.option.ranged && d.option.weaponId && !d.option.natural) {
        if (C.ammoLeft(a, d.option) <= 0) {
          log(enc, `${a.name} is out of ${d.option.arrowHead ? d.option.arrowHead + 's' : 'arrows'}.`, 'fizzle');
          return;
        }
        a.inventory[d.option.ammo || 'arrows'] -= 1;
      }
      const paid = payStamina(enc, a, d.stamina);
      if (!paid) return;
      if (paid === 'spent' && d.option) d.option = Object.assign({}, d.option, { spent: true });
      // Walls in the way: solid ones stop everything, others stop blades or missiles; swirling
      // winds carry missiles astray.
      // A shrouded target (Bless + Shadow) is hard to pick out at range.
      if (d.type === 'strike' && distance >= 2) {
        const missile = d.option.ranged || !!d.option.spell;
        const lc = G.Terrain && enc.tiles ? G.Terrain.lineCheck(enc, posAtStart[d.actor], posAtStart[d.target], missile ? 'missile' : 'melee') : { blocked: false, miss: 0 };
        if (lc.blocked) return log(enc, `The ${lc.by.toLowerCase()} stops ${a.name}'s ${label}.`, 'fizzle');
        const shroud = G.Conditions ? G.Conditions.list(t).reduce((m, x) => Math.max(m, (CONFIG.conditions[x.key] || {}).shroud || 0), 0) : 0;
        if (shroud && missile) lc.miss = 1 - (1 - lc.miss) * (1 - shroud);
        if (lc.miss > 0 && missile) {
          const need = Math.round(lc.miss * 10);
          const r = await rollDie(roller, a.id, 10, `${a.name}: through ${shroud ? 'the shroud' : 'the winds'}`, `d10: ${need} or less goes astray`);
          if (r <= need) return log(enc, `${a.name}'s ${label} goes astray.`, 'fizzle');
        }
      }
      // Grappling is a directly opposed roll; guards never meet it.
      if (GRAPPLE_STEPS.includes(d.type)) return resolveGrapple(enc, chars, d, roller);
      if (d.type === 'strike' && d.option.spell) {
        if (!(await castSpell(enc, a, d.option, roller))) return;
      }

      // The target may react: block, parry or dodge, the ticks on their clock (they see it coming).
      const name = d.type === 'strike' ? d.option.label : ACTIONS[d.type].name;
      // Displacement (monster trait): the target isn't quite where it appears to be.
      const disp = d.type === 'strike' && t.traits && t.traits.displacement && !C.rank(a, 'truesight');
      if (disp) {
        const chance = d.option.ranged || d.option.spell ? disp.ranged : disp.melee;
        const r = await rollDie(roller, a.id, 10, `${a.name}: Find the real ${t.name}`, `d10: ${Math.round(chance * 10)} or less strikes only an illusion`);
        if (r <= Math.round(chance * 10)) return log(enc, `${a.name}'s ${name} passes through an illusion of ${t.name}.`, 'defend');
      }
      // margin: the contest's, once a defence has been rolled (else applyHit rolls the blow against the passive number).
      let failedDodge = false, beatThrough = 0, defPaid = false, margin = null;
      // Human Shield: someone holding a foe turns the held body into the blow (a block's ticks), if they can react.
      const shieldBody = d.type === 'strike' && C.rank(t, 'human_shield') && C.holding(t) !== a.id ? chars[C.holding(t)] : null;
      if (shieldBody && C.isActive(shieldBody) && linkOf(t).level !== 'clinch' && canReact(enc, chars, t.id)) {
        pushClock(enc, t.id, C.actionCost(t, 'block').ticks);
        log(enc, `${t.name} hauls ${shieldBody.name} into the way of ${a.name}'s ${name}.`, 'defend');
        const r = await applyHit(enc, chars, a, shieldBody, d.option, roller, { distance: dist(posAtStart[a.id], posAtStart[t.id]) });
        log(enc, `${shieldBody.name} takes it: ${r.text}`, 'hit');
        C.updateCondition(shieldBody);
        return;
      }
      const def = await askDefense(enc, chars, t, a, d, io);
      // Nobody defends themselves: a shield beside them may.
      const cover = !def && C.isActive(t) ? await askCover(enc, chars, t, a, d, io) : null;
      const coverPaid = cover ? payStamina(enc, cover.bearer, cover.o.stamina) : false;
      if (coverPaid) {
        const b = cover.bearer;
        const chk = await defenseCheck(enc, chars, b, 'block', d, roller, -cover.o.penalty - spentDefense(coverPaid));
        if (chk.ok) {
          log(enc, `${b.name} gets a shield in front of ${t.name} (${chk.total} vs ${chk.tn}).`, 'defend');
          await shieldAbsorb(enc, chars, a, b, d, roller, chk.margin);
          absorbImpact(enc, b, 'block', d);
          const theirs = weaponItem(a, d.option);
          if (b.shield) wearWeapon(enc, a, theirs, blowForce(d.option), 'blocked', b.shield.material);
          rebound(enc, a, d, 'block', b);
          return;
        }
        log(enc, `${b.name} reaches to cover ${t.name}, too late (${chk.total} vs ${chk.tn}).`, 'fail');
        margin = chk.margin;
      }
      if (def) {
        // Chosen blind (Feint): a defence that can't meet this blow is spent for nothing.
        const wrong = defenseUnavailable(t, def.type, d, chars, enc);
        if (wrong) log(enc, `${t.name} wastes a ${ACTIONS[def.type].name.toLowerCase()} (${wrong.toLowerCase()}).`, 'fail');
        else if ((defPaid = payStamina(enc, t, def.stamina))) {
          const chk = await defenseCheck(enc, chars, t, def.type, d, roller, -spentDefense(defPaid));
          margin = chk.margin;
          if (chk.ok) {
            if (def.type === 'block') {
              await shieldAbsorb(enc, chars, a, t, d, roller, chk.margin);
            } else {
              const verb = { parry: 'parries', offParry: 'catches on the parrying dagger', dodge: 'dodges' }[def.type];
              log(enc, `${t.name} ${verb} ${a.name}'s ${name} (${chk.total} vs ${chk.tn}).`, 'defend');
              if (def.type === 'dodge' && C.rank(t, 'counter_step')) t.status.counterStep = enc.now;
            }
            absorbImpact(enc, t, def.type, d);
            const parried = def.type === 'parry' || def.type === 'offParry';
            // A heavy swing the parrying weapon can't meet in full beats through it, weakened (parryCarry).
            const carry = parried && d.type === 'strike' ? parryCarryShare(t, def.type, d.option) : 0;
            if (d.type === 'strike') {
              const force = blowForce(d.option);
              const theirs = weaponItem(a, d.option);
              if (parried) {
                const mine = parryingWeapon(t, def.type);
                wearWeapon(enc, a, theirs, force, 'parried', Items.weaponMaterial(mine));
                wearWeapon(enc, t, mine, force, 'parry', theirs ? Items.weaponMaterial(theirs) : naturalMaterial(d.option));
              } else if (def.type === 'block' && t.shield) wearWeapon(enc, a, theirs, force, 'blocked', t.shield.material);
            }
            const through = carry > 0 && d.option.damage.some((x) => Math.floor(x * carry) > 0);
            if (through) {
              beatThrough = carry;
              log(enc, `${a.name}'s ${name} beats through the parry (${Math.round(carry * 100)}% of its force carries on).`, 'hit');
            }
            if (!through && def.type !== 'dodge') rebound(enc, a, d, def.type, t);
            if (!through && parried && C.isActive(t) && C.isActive(a)) await riposte(enc, chars, t, a, def.type, io, posAtStart);
            if (!through && parried && C.rank(t, 'bind') && C.isActive(t) && C.wieldedWeapon(a) && payStamina(enc, t, C.actionCost(t, 'disarm').stamina)) {
              log(enc, `${t.name} binds ${a.name}'s blade.`, 'defend');
              await resolveManeuver(enc, chars, { actor: t.id, target: a.id, type: 'disarm' }, roller);
            }
            if (!through) {
              if (def.type === 'dodge' && d.type === 'strike') await sweepOn(enc, chars, a, t, d, io, posAtStart, 'carries past');
              return;
            }
          } else {
            log(enc, `${t.name}'s ${ACTIONS[def.type].name.toLowerCase()} fails (${chk.total} vs ${chk.tn}).`, 'fail');
            if (def.type === 'dodge') failedDodge = true;
          }
        }
      }

      if (d.type === 'strike' && d.option.rust) return rustTouch(enc, a, t, d.option.rust);
      if (d.type === 'strike' && d.option.web) {
        const W = CONFIG.web;
        t.status.webbed = Math.min(W.maxLayers, (t.status.webbed || 0) + d.option.web);
        return log(enc, `${a.name}'s web sticks to ${t.name} (${t.status.webbed} layer${t.status.webbed > 1 ? 's' : ''}: every action costs more).`, 'hit');
      }
      if (d.type === 'strike') {
        const half = failedDodge && C.rank(t, 'roll_with_it');
        const packN = G.Effects.sum(a, 'pack');
        const pack = packN
          ? Math.min(packN, enc.ids.filter((o) => o !== a.id && o !== t.id && chars[o].side === a.side && C.isActive(chars[o]) && dist(posAtStart[o], posAtStart[t.id]) <= 1).length)
          : 0;
        // A ward meets spells and missiles first.
        let hitOpt = d.option;
        if (G.Magic && G.Conditions && G.Conditions.has(t, 'warded') && (d.option.spell || d.option.ranged)) {
          const w = G.Magic.wardAgainst(enc, t, d.option, !!d.option.ranged);
          if (w.deflect) {
            const r0 = await rollDie(roller, t.id, 10, `${t.name}: ward of wind`, 'd10: 5 or less turns it aside');
            if (r0 <= 5) return log(enc, `${t.name}'s ward of wind turns ${a.name}'s ${name} aside.`, 'defend');
          }
          if (w.blocked) return;
          hitOpt = Object.assign({}, d.option, { damage: w.damage || d.option.damage, spell: d.option.spell ? Object.assign({}, d.option.spell, { magnitude: w.magnitude }) : undefined });
        }
        // A bane blade (enchantments.yaml strike.slay: [{trait, damage}]) bites harder into what it was made for.
        const blade = weaponItem(a, d.option);
        const fx = blade ? C.weaponStrike(blade) : {};
        // Worn bane gear (gauntlets that slay dragons: effects.slay) counts for any blow but a spell or an arrow.
        const gearSlay = d.option.spell || d.option.ranged ? [] : C.gearSources(a).flatMap((x) => x.effects.slay || []);
        // An oil worked into the blade (items.yaml kind oil: coat {slay, hits}) is used up a landed blow at a time.
        const coat = blade && blade.coat && blade.coat.hits > 0 ? blade.coat : null;
        const coatSlay = coat ? coat.slay.filter((x) => G.Effects.has(t, x.trait)).reduce((n, x) => n + (x.damage || 0), 0) : 0;
        const slay = coatSlay + (fx.slay || []).concat(gearSlay).filter((x) => G.Effects.has(t, x.trait)).reduce((n, x) => n + (x.damage || 0), 0);
        if (slay) { hitOpt = Object.assign({}, hitOpt, { damage: hitOpt.damage.slice() }); hitOpt.damage[C.mainIndex(hitOpt.damage)] += slay; }
        if (coat && --coat.hits <= 0) delete blade.coat;
        // What beat through a parry lands with that share of its force (and of its punch into armor).
        if (beatThrough) hitOpt = Object.assign({}, hitOpt, { damage: hitOpt.damage.map((x) => Math.floor(x * beatThrough)), punch: (hitOpt.punch || 0) * beatThrough });
        const pre = { stamina: t.stamina, load: C.woundLoad(t) };
        const r = await applyHit(enc, chars, a, t, hitOpt, roller, { half, distance, pack, margin: margin == null ? undefined : margin });
        const note = isCramped(a, d.option, distance)
          ? (CONFIG.range.closeRule === 'blunt' ? ' (cramped: blunt, half force)' : ' (cramped: half damage)') : d.option.ranged && d.option.longRange && distance > d.option.longRange ? ' (long range)' : '';
        log(enc, `${a.name}'s ${name} hits ${t.name}${half ? ' (Roll With It: half)' : ''}${pack ? ` (pack +${pack})` : ''}${coatSlay ? ` (${coat.name.toLowerCase()} +${coatSlay})` : ''}${note}: ${r.text}`, 'hit');
        if (coat && !blade.coat) log(enc, `The ${coat.name.toLowerCase()} on ${a.name}'s ${Items.itemName(blade)} is spent.`, 'info');
        // Kindled (Bless + Fire): a blade wreathed in flame sets what it strikes burning.
        if (G.Effects.has(a, 'kindled') && !d.option.ranged && !d.option.spell && C.isActive(t) && !C.tireless(t)) {
          G.Conditions.add(t, 'burning', { beats: 2, mag: 1, src: a.id });
          log(enc, `${t.name} catches fire.`, 'hit');
        }
        if (d.option.spell && G.Magic && G.Magic.afterHit) await G.Magic.afterHit(enc, chars, a, t, d.option, r.hit, roller);
        // A charged weapon (Charge Item) fires its bolt or bane into what it hits.
        if (blade && blade.charged && !d.option.spell && G.Magic) await G.Magic.chargedHit(enc, chars, a, t, blade, roller, posAtStart);
        if (blade && Object.keys(fx).length) await strikeEffects(enc, chars, a, t, blade, fx, roller, t.stamina < pre.stamina || C.woundLoad(t) > pre.load, posAtStart);
        // A natural weapon that saps (weapons.yaml trait.sap: the Avatar's claws), as an enchanted blade's strike does.
        else if (!blade && d.option.sap) await strikeEffects(enc, chars, a, t, { name: d.option.label || 'The blow' }, { sap: d.option.sap }, roller, t.stamina < pre.stamina || C.woundLoad(t) > pre.load, posAtStart);
        // Gear that bites back (effects.retaliate): whoever lands a melee blow on the wearer takes an element's blow.
        if (!d.option.ranged && !d.option.spell && G.Magic && C.isActive(a)) for (const x of G.Effects.list(t, 'retaliate')) await G.Magic.elementBlow(enc, chars, t, a, x.elem, x.mag, roller, x.name || `${Items.itemName(x.from) || x.from.name}`, { from: posAtStart[t.id] });
        // A conjured elemental's blows carry its element.
        if (a.traits && a.traits.element && !d.option.spell && G.Magic && C.isActive(t)) await G.Magic.onHit(enc, chars, a, t, a.traits.element, roller, { from: posAtStart[a.id] });
        // Springy armor (chitin): the blow rebounds and jars the attacker.
        const recoil = t.armor && t.armor.durability > 0 && (G.DATA.ARMOR[t.armor.type] || {}).recoil;
        if (recoil && !d.option.ranged && !d.option.spell && !C.tireless(a)) {
          const jar = Math.min(a.stamina - 1, recoil);
          if (jar > 0) { a.stamina -= jar; log(enc, `The springy ${t.armor.type === 'chitin' ? 'chitin' : 'hide'} jars ${a.name}'s arms (−${jar} stamina).`, 'fail'); }
        }
        if (!C.isActive(t)) spoil(enc, t, null);
        if (!C.isActive(t)) await sweepOn(enc, chars, a, t, d, io, posAtStart, 'carries through');
        if ((d.option.unarmed === 'kick' || d.option.unarmed === 'shieldBash' || d.option.knockdown) && C.isActive(t) && !t.status.prone) {
          const kd = d.option.knockdown;
          const k = await knockdownCheck(roller, a, t, (C.rank(a, 'trip') ? CONFIG.maneuver.tripFeatBonus : 0) + (kd ? kd.bonus : 0), 'Knockdown');
          if (k.margin >= (kd ? kd.margin : CONFIG.maneuver.kickKnockdownMargin)) {
            knockDown(enc, t);
            log(enc, `${t.name} falls prone (${k.a} vs ${k.b}).`, 'hit');
          }
        }
        return;
      }
      await resolveManeuver(enc, chars, d, roller);
      return;
    }

    if (!payStamina(enc, a, d.stamina)) return;
    switch (d.type) {
      case 'standUp':
        a.status.prone = false;
        log(enc, `${a.name} stands up.`);
        break;
      case 'readyPrimary':
      case 'drawSidearm':
      case 'pickUp': {
        const want = d.type === 'pickUp' ? pickUpTarget(a) : d.type === 'drawSidearm' ? a.sidearm : primaryWeaponId(a);
        if (!want || (d.type !== 'pickUp' && a.status.dropped.includes(want))) { log(enc, `${a.name} has nothing to take up.`, 'fizzle'); break; }
        const fell = takeInHand(a, want);
        const w = a.weapons.find((x) => x.id === want);
        log(enc, `${a.name} ${fell ? `drops ${Items.itemName(fell)} and ` : ''}${d.type === 'pickUp' ? 'picks up' : d.type === 'drawSidearm' ? 'draws' : 'readies'} ${Items.itemName(w)}.`);
        break;
      }
      case 'dropWeapon': {
        const w = dropHeld(a);
        if (w) log(enc, `${a.name} drops ${Items.itemName(w)}.`);
        break;
      }
      case 'cast':
        if (G.Magic) await G.Magic.resolveCast(enc, chars, d, roller, posAtStart);
        break;
      case 'bait':
      case 'readIntent': {
        if (!t || !C.isActive(t)) break;
        const R = CONFIG.social;
        if (dist(posAtStart[a.id], posAtStart[t.id]) > R[d.type].range) { log(enc, `${t.name} is too far.`, 'fizzle'); break; }
        if (d.type === 'bait') {
          const o = await opposed(roller, a, Math.floor(C.attr(a, 'CHA') / 2) + feintScore(a), 'Bait', t, Math.floor(C.attr(t, 'WIS') / 2) + readScore(t), 'See through it');
          if (o.margin > 0) {
            // The bait leaves them off balance: they defend worse for the round.
            if (G.Conditions) G.Conditions.add(t, 'baited', { beats: 1, src: a.id });
            if (G.Conditions && C.rank(a, 'dirty_trick')) { G.Conditions.add(t, 'exposed', { beats: 1, src: a.id }); log(enc, `${t.name} stands wide open.`, 'hit'); }
            log(enc, `${a.name} baits ${t.name}, who commits too early and is off balance (${o.a} vs ${o.b}).`, 'hit');
          } else log(enc, `${t.name} sees through ${a.name}'s bait (${o.a} vs ${o.b}).`, 'fail');
        } else {
          // The reader rolls against a number they can't see: a true read, nothing, or a
          // confident misread that looks just like a true one.
          const RI = R.readIntent;
          const bonus = Math.floor(C.attr(a, 'WIS') / 2) + readScore(a);
          const tn = RI.tn + Math.floor(C.attr(t, 'CHA') / 2) + feintScore(t);
          const r = await rollDie(roller, a.id, 10, `${a.name}: Read intent`, `d10 + ${bonus} (WIS) against ${t.name}'s guarded face`);
          const margin = r + bonus - tn;
          if (margin < 0 && margin > -RI.misreadBy) {
            log(enc, `${a.name} studies ${t.name} but can't read them.`, 'fail');
            break;
          }
          const truth = margin >= 0;
          const note = intentNote(enc, chars, t, truth, r);
          if (G.Conditions) G.Conditions.add(a, 'reading', { beats: RI.beats || 1, vs: t.id, src: a.id, truth, note });
          log(enc, `${a.name} reads ${t.name}: ${note}`, 'defend');
        }
        break;
      }
      case 'tearFree': {
        const W = CONFIG.web;
        let bonus = Math.floor(C.attr(a, 'STR') / 2);
        if (!a.status.webbed && G.Conditions && !G.Conditions.canMove(a)) {
          const root = G.Conditions.list(a).find((x) => (CONFIG.conditions[x.key] || {}).noMove);
          bonus = Math.floor(C.attr(a, CONFIG.conditions[root.key].breakAttr || 'STR') / 2);
          const tn = W.tearTN + (root ? root.mag - 1 : 0);
          const r = await rollDie(roller, a.id, 10, `${a.name}: Break free`, `d10 + ${bonus} ≥ ${tn}`);
          if (r + bonus >= tn) { G.Conditions.remove(a, root.key); log(enc, `${a.name} breaks free (${r + bonus}).`, 'defend'); }
          else log(enc, `${a.name} strains against the roots (${r + bonus} vs ${tn}).`, 'fail');
          break;
        }
        const r = await rollDie(roller, a.id, 10, `${a.name}: Tear free`, `d10 + ${bonus} ≥ ${W.tearTN}`);
        if (r + bonus >= W.tearTN) { a.status.webbed = 0; log(enc, `${a.name} tears free of the webs (${r + bonus}).`, 'defend'); }
        else log(enc, `${a.name} strains against the webs (${r + bonus} vs ${W.tearTN}).`, 'fail');
        break;
      }
      case 'release':
        if (C.holding(a) && chars[C.holding(a)]) {
          setGrapple(chars, a, chars[C.holding(a)], null);
          log(enc, `${a.name} lets go.`);
        }
        break;
      case 'vanish':
        if (G.Conditions) { G.Conditions.add(a, 'unseen', { beats: 2, src: a.id }); log(enc, `${a.name} slips out of sight.`, 'defend'); }
        break;
      case 'feign':
        knockDown(enc, a);
        if (G.Conditions) G.Conditions.add(a, 'feigning', { beats: 99, src: a.id });
        log(enc, `${a.name} crumples and lies still.`, 'death');
        break;
      case 'rally': {
        enc.rallied = enc.rallied || {};
        if (CONFIG.stamina && CONFIG.stamina.regen) {
          // R1 gives everyone their breath back each beat, struck or not; Rally gives it now: a beat's regeneration at
          // once to each of my side within 3 squares, and the collapsed among them come round.
          const heard = enc.ids.filter((o) => chars[o].side === a.side && !chars[o].status.dead && !C.tireless(chars[o]) && (C.isActive(chars[o]) || C.collapsed(chars[o])) && dist(posAtStart[a.id], enc.pos[o]) <= 3);
          const bits = [];
          for (const o of heard) {
            const f = chars[o];
            const r = Math.max(1, C.beatRegen(f, false));
            const before = f.stamina;
            const woke = C.collapsed(f) && C.comeRound(f, r);
            if (!woke) f.stamina = Math.min(C.maxStamina(f), f.stamina + r);
            enc.rallied[o] = enc.beat;
            if (woke) bits.push(`${f.name} comes round`);
            else if (f.stamina > before) bits.push(`${f.name} +${f.stamina - before}`);
          }
          log(enc, `${a.name} rallies ${heard.length > 1 ? 'their side' : 'themself'}${bits.length ? `: ${bits.join(', ')}` : ''}.`, 'defend');
          break;
        }
        const heard = enc.ids.filter((o) => chars[o].side === a.side && C.isActive(chars[o]) && dist(posAtStart[a.id], enc.pos[o]) <= 3);
        for (const o of heard) enc.rallied[o] = enc.beat;
        log(enc, `${a.name} rallies ${heard.length > 1 ? 'their side' : 'themself'}: they will get their breath back this beat, struck or not.`, 'defend');
        break;
      }
      case 'command':
        if (t && C.isActive(t)) {
          // A word that hurries a friend: their clock comes `command` ticks sooner (never before now).
          const gift = Math.min(CONFIG.clock.command, Math.max(0, (enc.clock[t.id] || 0) - enc.now));
          if (enc.waits[t.id]) { delete enc.waits[t.id]; enc.clock[t.id] = enc.now; }
          else enc.clock[t.id] -= gift;
          log(enc, `${a.name} commands ${t.name}: ${gift} ticks sooner.`, 'defend');
        }
        break;
      case 'rouse':
        if (t && t.status.unconscious && !t.status.dead) {
          enc.roused = enc.roused || {};
          enc.roused[t.id] = true;
          t.stamina = Math.max(1, Math.floor(C.maxStamina(t) / 4));
          C.comeRound(t);
          C.updateCondition(t);
          log(enc, `${a.name} hauls ${t.name} to their feet.`, 'defend');
        }
        break;
      case 'demoralize': {
        const targets = C.rank(a, 'dread') ? enc.ids.filter((o) => chars[o].side !== a.side && C.isActive(chars[o]) && dist(posAtStart[a.id], enc.pos[o]) <= 3) : t ? [t.id] : [];
        const bonus = Math.floor(Math.max(C.attr(a, 'STR'), C.attr(a, 'CHA')) / 2) + C.skill(a, 'intimidation');
        for (const o of targets) {
          const f = chars[o];
          const r = await opposed(roller, a, bonus, 'Demoralize', f, Math.floor(C.attr(f, 'WIL') / 2), 'Hold their nerve');
          if (r.margin > 0 && G.Conditions) { G.Conditions.add(f, 'frightened', { beats: 1, src: a.id }); log(enc, `${f.name} quails before ${a.name} (${r.a} vs ${r.b}).`, 'hit'); }
          else log(enc, `${f.name} holds their nerve against ${a.name} (${r.a} vs ${r.b}).`, 'fail');
        }
        break;
      }
      case 'nameWeakness':
        if (t && G.Conditions) { G.Conditions.add(t, 'named', { beats: 2, src: a.id }); log(enc, `${a.name} names ${t.name}'s weakness: its hide will not save it now.`, 'hit'); }
        break;
      case 'cauterize':
        if (t && !t.status.dead && C.bleeding(t) > 0) {
          C.bindWounds(t);
          C.harm(t, CONFIG.wounds.cauterize, 'torso', 'burn');
          C.updateCondition(t);
          log(enc, `${a.name} sears ${t === a ? 'their' : t.name + "'s"} wounds shut; the bleeding stops (a burn).`, 'defend');
        }
        break;
      case 'drink': {
        const gid = d.option && d.option.good, g = goodDef(gid), P = a.inventory.potions || {};
        if (!t || !g || !(P[gid] > 0) || t.status.dead) { log(enc, `${a.name} has nothing to drink.`, 'fizzle'); break; }
        P[gid] -= 1;
        if (!P[gid]) delete P[gid];
        const r = C.potionUse(t, g.use, true);
        C.updateCondition(t);
        log(enc, `${a.name} ${t === a ? 'drinks' : `gives ${t.name}`} a ${g.name.toLowerCase()}${r.ok ? `; ${r.line}` : ''}.`, 'defend');
        break;
      }
      case 'bandage':
        if (t && a.inventory.bandages > 0) {
          a.inventory.bandages -= 1;
          const bound = C.bindWounds(t);
          const m = await tendWound(roller, a, t);
          log(enc, `${a.name} bandages ${t === a ? 'themself' : t.name}${bound ? '; the bleeding stops' : ''}${m}.`, 'defend');
        }
        break;
    }
  }

  // Medicine on a wound (CONFIG.wounds.tend): the worst wound not yet tended, d10 + Medicine + ⌊(INT + WIS) / 4⌋
  // against tn + its severity; made, it is a step better. Each wound is tended once. Returns the log's words.
  async function tendWound(roller, a, t) {
    const T = CONFIG.wounds.tend;
    const w = C.wounds(t).filter((x) => x.sev > 0 && !x.tended).sort((x, y) => y.sev - x.sev)[0];
    if (!w) return '';
    w.tended = true;
    const bonus = C.skill(a, 'medicine') + Math.floor((C.attr(a, 'INT') + C.attr(a, 'WIS')) / 4);
    const need = T.tn + w.sev;
    const r = await rollDie(roller, a.id, CONFIG.maneuver.die, `${a.name}: Medicine`, `d10 + ${bonus} against ${need}`);
    if (r + bonus < need) return ` (Medicine ${r + bonus} against ${need}: no better)`;
    const place = (CONFIG.locations.names[w.place] || w.place).toLowerCase();
    w.sev -= 1;
    w.bleed = Math.min(w.bleed || 0, w.sev);
    t.wounds = C.wounds(t).filter((x) => x.sev > 0);
    if (C.isDown(t)) C.mendWounds(t, 0, 0); // under the boxes again: they come to
    return ` (Medicine ${r + bonus} against ${need}: the ${place} wound a step better)`;
  }

  // What an enchanted weapon's blow carries (enchantments.yaml `strike`), once it has landed:
  //   onHit {cond, rounds, chance}   a condition, resisted as a spell (Magic.afflict) — stun, roots
  //   element {elem, mag}             an element's blow as well (a burning blade)
  //   sap {attr, n, stamina}         drains an attribute and stamina into the wielder
  //   armorWear n                    eats the target's armor
  //   riled n                        the wielder is Riled: +n to all mitigation until next hurt
  // `landed`: the blow did harm (onHit, sap and armorWear need it; an element burns regardless).
  async function strikeEffects(enc, chars, a, t, blade, fx, roller, landed, pos) {
    const name = Items.itemName(blade);
    if (fx.riled && C.isActive(a) && G.Conditions) {
      G.Conditions.add(a, 'riled', { beats: 99, mag: fx.riled, src: a.id });
      log(enc, `${name} rouses ${a.name}: riled (+${fx.riled} to all mitigation until hurt).`, 'defend');
    }
    if (fx.element && G.Magic && !t.status.dead) await G.Magic.elementBlow(enc, chars, a, t, fx.element.elem, fx.element.mag, roller, name, { from: pos[a.id] });
    if (!landed) return;
    if (fx.armorWear && t.armor && t.armor.durability > 0) {
      t.armor.durability = Math.max(0, t.armor.durability - fx.armorWear);
      log(enc, `${name} eats at ${t.name}'s armor (durability −${fx.armorWear}).`, 'hit');
    }
    if (fx.sap && !t.status.dead) {
      const S = fx.sap;
      if (S.place && S.n) C.harm(t, S.n, S.place, 'sapped');
      const took = C.tireless(t) ? 0 : Math.min(t.stamina, S.stamina || 0);
      t.stamina -= took;
      const got = Math.min(took, C.maxStamina(a) - a.stamina);
      if (got > 0) a.stamina += got;
      C.updateCondition(t);
      log(enc, `${name} saps ${t.name} (${[S.place ? `${S.n} harm at the ${(CONFIG.locations.names[S.place] || S.place).toLowerCase()}` : null, took ? `−${took} stamina` : null].filter(Boolean).join(', ')})${got ? `; ${a.name} +${got} stamina` : ''}.`, 'hit');
    }
    if (fx.onHit && C.isActive(t) && G.Magic) {
      const H = fx.onHit;
      const need = Math.round((H.chance == null ? 1 : H.chance) * 10);
      const r = need >= 10 ? 1 : await rollDie(roller, a.id, 10, `${a.name}: ${name}`, `d10 ≤ ${need}: ${(CONFIG.conditions[H.cond] || {}).name || H.cond}`);
      if (r <= need) await G.Magic.afflict(enc, a, t, H.cond, { beats: H.beats || 1, mag: H.mag || 1 }, roller);
    }
  }

  // Spend a prep (or, overchannelling, harm) and roll backlash. Returns false if the spell fails to go off.
  async function castSpell(enc, a, opt, roller) {
    // An item's power: a charge, no prep, no backlash.
    if (opt.power) {
      if (!G.Magic.usePower(a, opt)) { log(enc, `${a.name}'s ${opt.power.name} has nothing left in it.`, 'fizzle'); return false; }
      return true;
    }
    if (opt.unprepped) {
      // Overchannel: no prep; the casting is paid from the body (Character.harm).
      const n = G.Magic.overchannelCost(opt.spell.tier);
      if (n > G.Magic.overchannelRoom(a)) { log(enc, `${a.name} can't force ${opt.spell.name} out unprepped.`, 'fizzle'); return false; }
      C.harm(a, n, 'head', 'strain');
      C.updateCondition(a);
      log(enc, `${a.name} overchannels ${opt.spell.name}: ${n} harm, no prep.`, 'hit');
    } else if (!G.Magic.spendPrep(a, opt.prep)) {
      log(enc, `${a.name} has no ${opt.spell.name} prepped.`, 'fizzle');
      return false;
    }
    // A potion, scroll or talisman: no backlash (its maker paid at the prep).
    if (opt.form) return true;
    // A reagent that mends (its trait): the caster, as the spell goes.
    if (opt.spell.mend) a.stamina = Math.min(C.maxStamina(a), a.stamina + opt.spell.mend);
    const lost = await G.Magic.backlash(a, opt.spell.tier, roller, opt.spell.backlash);
    if (lost > 0) {
      a.stamina = Math.max(0, a.stamina - lost);
      enc.struck[a.id] = (enc.struck[a.id] || 0) + lost;
      C.updateCondition(a);
      log(enc, `Backlash: ${a.name} loses ${lost} stamina.`, 'fail');
      if (!C.isActive(a)) {
        log(enc, `${a.name} collapses from the backlash; the spell fails.`, 'death');
        return false;
      }
    }
    return true;
  }

  function knockDown(enc, t) {
    t.status.prone = true;
    spoil(enc, t, 'knocked down');
  }

  // Rust (monster trait): no wound, but iron and steel armor corrodes (bronze doesn't rust).
  function rustTouch(enc, a, t, amount) {
    const metal = t.armor && Items.rusts(Object.assign({ kind: 'armor' }, t.armor)) && t.armor.durability > 0;
    if (!metal) return log(enc, `${a.name}'s antennae brush ${t.name}, finding nothing that rusts.`, 'fizzle');
    t.armor.durability = Math.max(0, t.armor.durability - amount);
    log(enc, `${a.name}'s antennae touch ${t.name}'s armor: it flakes with rust (durability −${amount}${t.armor.durability ? '' : ', destroyed'}).`, 'hit');
  }

  async function shieldAbsorb(enc, chars, a, t, d, roller, margin) {
    const s = t.shield;
    const ss = Items.shieldStats(s);
    const v = d.type === 'strike' ? d.option.damage : [0, 0, 0];
    const W = CONFIG.shieldWear;
    const wear = Math.round((v[0] * W.P + v[1] * W.S + v[2] * W.B) * (CONFIG.shieldWearScale || 1) * Items.wearMult(s));
    s.durability = Math.max(0, s.durability - wear);
    if (d.type === 'strike' && d.option.rust && Items.rusts(s)) {
      s.durability = Math.max(0, s.durability - d.option.rust);
      log(enc, `The rusting antennae eat into ${t.name}'s ${s.material}-bound shield (durability −${d.option.rust}).`, 'hit');
    }
    const label = d.type === 'strike' ? d.option.label : d.type;
    let msg = `${t.name} blocks ${a.name}'s ${label} with the shield (durability −${wear})`;
    let force = v[0] + v[1] + v[2];
    if (C.rank(a, 'shield_breaker')) force *= 2;
    const power = d.type === 'strike' && ((CONFIG.powerModes || []).includes(d.option.mode) || d.option.shieldCrush);
    const weapon = d.type === 'strike' && d.option.weaponType ? WEAPONS[d.option.weaponType] : null;
    const blade = d.type === 'strike' ? weaponItem(a, d.option) : null;
    const bladeMaterial = blade ? Items.weaponMaterial(blade) : weapon && weapon.material;
    let broken = false;
    if (power && weapon && bladeMaterial && !ss.unbreakable && Items.hardness(bladeMaterial) >= Items.hardness(s.material)) {
      s.durability = 0;
      broken = true;
      msg += ', and the Powerful blow breaks it';
    } else if (force > ss.threshold) {
      const chance = Math.min(100, (force - ss.threshold) * CONFIG.shieldBreakPerPoint);
      const r = await rollDie(roller, a.id, 100, `${a.name}: Shield break`, `d100 ≤ ${chance} breaks it (force ${force} vs threshold ${ss.threshold})`);
      if (r <= chance) {
        s.durability = 0;
        broken = true;
        msg += ', and the shield shatters';
      }
    }
    if (s.durability <= 0 && !broken) msg += ', and the shield breaks';
    log(enc, msg + '.', 'defend');
    // A blocked Powerful blow still drives through: force above the threshold lands as blunt.
    if (power && CONFIG.powerPushThrough && force > ss.threshold && C.isActive(t)) {
      const excess = Math.round((force - ss.threshold) / (C.rank(a, 'shield_breaker') ? 2 : 1));
      const push = { kind: 'strike', motion: 'swing', weaponType: d.option.weaponType, damage: [0, 0, excess], label: 'push-through' };
      const r = await applyHit(enc, chars, a, t, push, roller, { margin });
      log(enc, `The blow drives through the shield into ${t.name}: ${r.text}`, 'hit');
    }
  }

  // ---- Weapon wear (CONFIG.weaponWear) ------------------------------------------------------
  // The weapon item behind an attack option (natural weapons and spells have none).
  function weaponItem(c, option) {
    return option && option.weaponId && !option.natural && !option.ranged ? c.weapons.find((w) => w.id === option.weaponId) || null : null;
  }

  function armorMaterial(armor) {
    return Items.materialOf(Object.assign({ kind: 'armor' }, armor));
  }

  // What a natural weapon is made of (a claw is bone), for wear on the blade that meets it.
  function naturalMaterial(option) {
    return option && option.weaponType && WEAPONS[option.weaponType] ? WEAPONS[option.weaponType].material || 'bone' : null;
  }

  // Wear = the blow's force × rate × fragility × (what it meets ÷ its own hardness), less against organic
  // materials (weaponWear.organic). Durability stays whole: the
  // fraction of a point is carried on the weapon (w.wearCarry) to the next knock, so small knocks add up instead of
  // rounding away (or up). A weapon that drops below half says so; one that reaches 0 breaks.
  function wearWeapon(enc, owner, w, force, rate, against) {
    const W = CONFIG.weaponWear;
    const max = Items.weaponMaxDurability(w);
    if (!W || !max || !against || !force) return;
    const own = Items.hardness(Items.weaponMaterial(w)) || 1;
    const give = (G.DATA.MATERIALS[against] || {}).organic ? W.organic || 1 : 1; // horn and chitin give under an edge
    const raw = (w.wearCarry || 0) + force * W[rate] * (WEAPONS[w.type].fragility || 1) * (Items.hardness(against) / own) * give * Items.wearMult(w);
    const wear = Math.floor(raw);
    w.wearCarry = Math.round((raw - wear) * 1000) / 1000;
    if (wear <= 0) return;
    const before = Items.weaponDurability(w);
    w.durability = Math.max(0, before - wear);
    if (w.durability <= 0) log(enc, `${owner.name}'s ${Items.itemName(w).toLowerCase()} breaks.`, 'hit');
    else if (before > max / 2 && w.durability <= max / 2) log(enc, `${owner.name}'s ${Items.itemName(w).toLowerCase()} is badly worn (${w.durability}/${max}).`, 'fail');
  }

  // A defence that works still costs the defender something of the blow's force (CONFIG.defense.absorb):
  // a block takes most of it on the arm, a parry some, a dodge none.
  function absorbImpact(enc, t, kind, d) {
    const share = CONFIG.defense.absorb && CONFIG.defense.absorb[kind];
    if (!share || d.type !== 'strike' || C.tireless(t) || !C.isActive(t)) return;
    const loss = Math.min(t.stamina, Math.round(blowForce(d.option) * share));
    if (loss <= 0) return;
    t.stamina -= loss;
    enc.struck[t.id] = (enc.struck[t.id] || 0) + loss;
    C.updateCondition(t);
    log(enc, `The blow jars ${t.name} (−${loss} stamina).`, 'hit');
  }

  // CONFIG.clock.rebound: a blow blocked or parried costs the attacker a share of its ticks getting the weapon back
  // (more for a parry with Beat), on their clock.
  function rebound(enc, a, d, kind, t) {
    const R = CONFIG.clock.rebound;
    if (!R || !d.ticks || !(kind in R) || !enc.clock || enc.clock[a.id] == null) return;
    const share = R[kind] + (kind === 'block' ? 0 : G.Effects.sum(t, 'recoil') * (R.perRank || 0));
    const lose = Math.round(d.ticks * share);
    if (lose <= 0) return;
    enc.clock[a.id] += lose;
    const what = kind === 'block' ? 'off the shield' : 'off the parry';
    log(enc, `${a.name}'s blow rebounds ${what}: +${lose} ticks.`, 'defend');
  }

  // Sweep: a two-handed swing carries on into one more foe beside its target and in reach, free, at half its force
  // (that foe may defend).
  async function sweep(enc, chars, a, d, io) {
    const o = d.option;
    if (!C.rank(a, 'sweep') || !C.isActive(a) || o.ranged || o.spell || !o.weaponId || o.motion === 'thrust' || o.offhand) return;
    const w = a.weapons.find((x) => x.id === o.weaponId);
    if (!w || WEAPONS[w.type].hands !== 2) return;
    const me = enc.pos[a.id], at = enc.pos[d.target];
    const next = enc.ids.find((x) => x !== d.target && chars[x].side !== a.side && C.isActive(chars[x]) && enc.pos[x] && dist(enc.pos[x], at) <= 1 && C.inRange(o, dist(me, enc.pos[x])));
    if (!next) return;
    const half = Object.assign({}, o, { damage: o.damage.map((v) => Math.floor(v / 2)), ap: 0, label: 'Sweep' });
    log(enc, `${a.name}'s swing sweeps on into ${chars[next].name}.`, 'pass');
    const sd = { actor: a.id, type: 'strike', option: half, target: next, ticks: 0, stamina: 0, n: ++enc.seq, opportunity: true, sweep: true, tick: enc.now, beat: enc.beat };
    enc.decls.push(sd);
    await resolveAction(enc, chars, sd, io, Object.assign({}, enc.pos));
    sd.done = true;
  }

  // Whirlwind (CONFIG.whirlwind): after the blow on its target, the same swing at every other foe it reaches, free, each
  // defending for itself. The blows carry no further (no sweep, no cleave).
  async function whirlwind(enc, chars, a, d, io) {
    const o = d.option, K = CONFIG.whirlwind;
    if (!K || !C.isActive(a) || !enc.pos[a.id]) return;
    const me = enc.pos[a.id];
    const foes = enc.ids.filter((x) => x !== d.target && chars[x].side !== a.side && C.isActive(chars[x]) && enc.pos[x] && C.inRange(o, dist(me, enc.pos[x])))
      .sort((x, y) => dist(me, enc.pos[x]) - dist(me, enc.pos[y]));
    for (const x of foes) {
      if (!C.isActive(a)) break;
      const f = K.force == null ? 1 : K.force;
      const wo = Object.assign({}, o, { whirlwind: false, sweep: true, exposes: false, label: 'Whirlwind', ticks: 0, lead: 0, stamina: 0, damage: o.damage.map((v) => Math.floor(v * f)), punch: (o.punch || 0) * f });
      log(enc, `${a.name}'s swing comes round on ${chars[x].name}.`, 'pass');
      const sd = { actor: a.id, type: 'strike', option: wo, target: x, ticks: 0, stamina: 0, n: ++enc.seq, opportunity: true, whirl: true, tick: enc.now, beat: enc.beat };
      enc.decls.push(sd);
      await resolveAction(enc, chars, sd, io, Object.assign({}, enc.pos));
      sd.done = true;
    }
  }

  // Cleave: a melee blow that drops its foe carries on, free, into another foe the same weapon can reach (the
  // striker chooses; that foe may defend). Once a blow.
  async function cleave(enc, chars, a, d, io) {
    if (!C.rank(a, 'cleave') || !C.isActive(a) || d.option.ranged || d.option.spell || !d.option.weaponId) return;
    const me = enc.pos[a.id];
    const foes = enc.ids.filter((o) => o !== d.target && chars[o].side !== a.side && C.isActive(chars[o]) && enc.pos[o])
      .sort((x, y) => dist(me, enc.pos[x]) - dist(me, enc.pos[y]));
    for (const o of foes) {
      const dd = dist(me, enc.pos[o]);
      const options = C.attackOptions(a)
        .filter((x) => x.weaponId === d.option.weaponId && !x.ranged && !x.spell && !x.exposes && C.inRange(x, dd) && !attackUnavailable(enc, a, x))
        .map((x) => Object.assign({}, x, { ap: 0 }));
      if (!options.length) continue;
      const pick = await react(enc, chars, { kind: 'opportunity', actor: a.id, target: o, options, ahead: ahead(enc, a.id), why: 'cleave' }, io);
      const opt = options.find((x) => x === pick || (pick && C.optionKey(x) === (typeof pick === 'string' ? pick : C.optionKey(pick))));
      if (!opt) continue;
      log(enc, `${a.name} cleaves on into ${chars[o].name}.`, 'pass');
      const sd = { actor: a.id, type: 'strike', option: opt, target: o, ticks: 0, stamina: opt.stamina, n: ++enc.seq, opportunity: true, cleave: true, tick: enc.now, beat: enc.beat };
      enc.decls.push(sd);
      await resolveAction(enc, chars, sd, io, Object.assign({}, enc.pos));
      sd.done = true;
      return;
    }
  }

  // A successful parry opens the attacker (CONFIG.defense.riposteOpen): the parrier may answer at once with a blow of
  // the parrying weapon that reaches them, paying its AP (none with the Riposte feat), and the attacker may defend it.
  // With riposteOpen off, only the feat's free thrust, undefended (as before 2026-11-03).
  async function riposte(enc, chars, t, a, kind, io, posAtStart) {
    const w = parryingWeapon(t, kind);
    if (!w) return;
    const free = C.rank(t, 'riposte') > 0;
    const d0 = dist(posAtStart[t.id], posAtStart[a.id]);
    if (!CONFIG.defense.riposteOpen) {
      if (!free || !Items.weaponStats(w).faces.point) return;
      const opt = C.attackOptions(t).find((o) => o.motion === 'thrust' && o.weaponId === w.id && !o.halfSword);
      if (!opt || d0 > opt.reach) return;
      if (!payStamina(enc, t, opt.stamina)) return;
      const r = await applyHit(enc, chars, t, a, opt, io && io.roller);
      return log(enc, `${t.name} ripostes: ${r.text}`, 'hit');
    }
    if (t.status.prone || isGrappled(t) || C.inClinch(t) || !canReact(enc, chars, t.id)) return;
    const options = C.attackOptions(t)
      .filter((o) => o.weaponId === w.id && !o.ranged && !o.spell && !o.exposes && o.mode !== 'power' && C.inRange(o, d0) && !attackUnavailable(enc, t, o))
      .map((o) => (free ? Object.assign({}, o, { ticks: 0 }) : o));
    if (!options.length) return;
    const pick = await react(enc, chars, { kind: 'opportunity', actor: t.id, target: a.id, options, ahead: ahead(enc, t.id), why: 'riposte' }, io);
    const opt = options.find((o) => o === pick || (pick && C.optionKey(o) === (typeof pick === 'string' ? pick : C.optionKey(pick))));
    if (!opt) return;
    pushClock(enc, t.id, opt.ticks);
    log(enc, `${t.name} ripostes.`, 'pass');
    const sd = { actor: t.id, type: 'strike', option: opt, target: a.id, ticks: opt.ticks, stamina: opt.stamina, n: ++enc.seq, opportunity: true, riposte: true, reaction: true, tick: enc.now, beat: enc.beat };
    enc.decls.push(sd);
    await resolveAction(enc, chars, sd, io, posAtStart);
    sd.done = true;
  }

  async function resolveManeuver(enc, chars, d, roller) {
    const a = chars[d.actor];
    const t = chars[d.target];
    const M = CONFIG.maneuver;
    if (d.type === 'shove') {
      const S = CONFIG.shove;
      const w = C.wieldedWeapon(a);
      const aB = Math.floor(C.attr(a, 'STR') / 2) + C.skill(a, 'athletics') + (w && WEAPONS[w.type].hands === 2 ? S.twoHandBonus : 0) + (C.shieldReady(a) ? S.shieldBonus || 0 : 0) + (C.rank(a, 'bull_rush') ? 2 : 0);
      const o = await opposed(roller, a, aB, dist(enc.pos[a.id], enc.pos[t.id]) > 1 ? 'Fend off' : 'Shove', t, stability(t), 'Hold ground');
      if (o.margin <= 0) return log(enc, `${a.name}'s shove fails (${o.a} vs ${o.b}).`, 'fail');
      const from = enc.pos[a.id], at = enc.pos[t.id];
      const want = o.margin >= S.farMargin ? 2 : 1;
      // Walls stop a shove (a body can't be driven into stone); a pit, a rune or a fire on the way takes it.
      const moved = await G.Magic.push(enc, chars, t, from, want, roller, false);
      if (moved) {
        log(enc, `${a.name} shoves ${t.name} back ${moved} square${moved > 1 ? 's' : ''} (${o.a} vs ${o.b}).`, 'hit');
        // Bull Rush: follow them into the square they were driven from.
        if (C.rank(a, 'bull_rush') && dist(from, at) <= 1 && !C.holding(a) && !enc.ids.some((o) => o !== t.id && C.isActive(chars[o]) && enc.pos[o].x === at.x && enc.pos[o].y === at.y)) {
          enc.pos[a.id] = { x: at.x, y: at.y };
          log(enc, `${a.name} follows through.`, 'pass');
        }
      }
      else if (o.margin >= S.farMargin) {
        knockDown(enc, t);
        log(enc, `${a.name} shoves ${t.name} against the obstacle and down (${o.a} vs ${o.b}).`, 'hit');
      } else log(enc, `${a.name} shoves ${t.name}, but there's nowhere to go (${o.a} vs ${o.b}).`, 'fail');
      return;
    }
    if (d.type === 'trip') {
      const bonus = (C.rank(a, 'trip') ? M.tripFeatBonus : 0) + (hookWeapon(a) ? 2 : 0);
      const k = await knockdownCheck(roller, a, t, bonus, 'Trip');
      if (k.margin >= (M.tripMargin || 1)) {
        knockDown(enc, t);
        log(enc, `${a.name} trips ${t.name}, who falls prone (${k.a} vs ${k.b}).`, 'hit');
      } else log(enc, `${a.name}'s trip fails (${k.a} vs ${k.b}).`, 'fail');
    } else if (d.type === 'disarm') {
      const w = C.wieldedWeapon(t);
      if (!w) return log(enc, `${t.name} has nothing to disarm.`, 'fizzle');
      const aB = Math.floor(C.combatAttr(a, 'DEX') / 2) + (C.rank(a, 'disarm') ? M.disarmFeatBonus : 0);
      const grip = WEAPONS[w.type].hands === 2 || (WEAPONS[w.type].hands === 1.5 && !C.shieldReady(t)) ? M.twoHandGripBonus : 0;
      const bB = Math.floor(C.combatAttr(t, 'DEX') / 2) + grip + (C.rank(t, 'iron_stance') ? M.ironStanceBonus : 0);
      const o = await opposed(roller, a, aB, 'Disarm', t, bB, 'Keep grip');
      if (o.margin > 0) {
        dropHeld(t);
        spoil(enc, t, 'disarmed');
        log(enc, `${a.name} disarms ${t.name}; ${Items.itemName(w)} falls (${o.a} vs ${o.b}).`, 'hit');
      } else log(enc, `${a.name}'s disarm fails (${o.a} vs ${o.b}).`, 'fail');
    }
  }

  // The beat each death happened in, for the window in which a Life restore can still call them back.
  function markDeaths(enc, chars) {
    for (const id of enc.ids) {
      const c = chars[id];
      if (c && c.status.dead && c.status.diedBeat == null && !c.conjured && !c.vanished) c.status.diedBeat = enc.beat;
    }
  }

  // ---- What happens to bodies each beat ------------------------------------------------------------------
  // beatBodies is the one place: constriction, bleeding and a torso wound's drain (beatBody), conditions' harm over
  // time and their countdown (Conditions.beat), regrowth, weariness, regeneration, a collapse running its course,
  // hold upkeep, webs loosening, the revive window. When the fight ends, settleFallen decides who bleeds out.
  function beatBodies(enc, chars) {
    log(enc, `Beat ${enc.beat}`, 'round');
    // Constrictors (trait constrict: { stamina, harm }) crush whoever they hold.
    for (const id of enc.ids) {
      const c = chars[id];
      const K = c && c.traits && c.traits.constrict;
      const held = K && C.isActive(c) && C.holding(c) ? chars[C.holding(c)] : null;
      if (!held || held.status.dead) continue;
      if (K.stamina && !C.tireless(held)) {
        const took = Math.min(held.stamina, K.stamina);
        held.stamina -= took;
        enc.struck[held.id] = (enc.struck[held.id] || 0) + took; // a crush is a blow: a share of regeneration (R1)
      }
      if (K.harm) C.harm(held, K.harm, 'torso', 'crush');
      const wasDown = held.status.unconscious;
      C.updateCondition(held);
      log(enc, `${c.name} crushes ${held.name} (${[K.stamina ? `−${K.stamina} stamina` : null, K.harm ? `${K.harm} harm` : null].filter(Boolean).join(', ')}).${held.status.dead ? ` ${held.name} is DEAD.` : held.status.unconscious && !wasDown ? ` ${held.name} ${downWord(held)}.` : ''}`, 'hit');
    }
    for (const id of enc.ids) {
      const c = chars[id];
      if (c.status.dead) continue;
      dyingBeat(enc, c);
      if (c.status.dead) continue;
      beatBody(enc, c);
      // Conditions: damage over time, then each counts down a beat.
      if (G.Conditions) for (const line of G.Conditions.beat(c)) log(enc, line, 'bleed');
      // A controlled fighter comes back to themselves when the spell ends or its caster falls.
      if (c.charmed) {
        const ctl = G.Conditions.get(c, 'controlled');
        if (ctl && chars[ctl.src] && !C.isActive(chars[ctl.src])) G.Conditions.remove(c, 'controlled');
        if (!G.Conditions.list(c).some((x) => (CONFIG.conditions[x.key] || {}).control)) {
          c.side = c.charmed.side; c.control = c.charmed.control; delete c.charmed;
          log(enc, `${c.name} comes back to themselves.`, 'pass');
        }
      }
      // Regrowth (monster trait regrow: { mend, stamina }): wounds close a step at a time and the bleeding stops, unless
      // burned this beat; a regrower down under its boxes again heaves itself up.
      const R = c.traits && c.traits.regrow;
      if (R && !(enc.burned || {})[id] && !c.status.dead) {
        const wasOut = c.status.unconscious;
        C.bindWounds(c);
        const healed = R.mend ? C.mendWounds(c, 1, R.mend) : 0;
        const before = c.stamina;
        c.stamina = Math.min(C.maxStamina(c), c.stamina + R.stamina);
        if (C.collapsed(c) && c.stamina > 0) { C.comeRound(c); upAgain(enc, c); }
        if (wasOut && !c.status.unconscious) { upAgain(enc, c); log(enc, `${c.name} heaves itself back up.`, 'death'); }
        if (healed || c.stamina > before) log(enc, `${c.name} regenerates${healed ? `: wounds ${healed} better` : ''}${c.stamina > before ? `${healed ? ' and' : ':'} ${c.stamina - before} stamina` : ''}.`);
      }
      // Weariness: the stamina a fighter spent or lost this beat lowers the most it can come back to.
      if (C.isActive(c)) C.wearyBeat(c, Math.max(0, ((enc.staminaAtBeat || {})[id] ?? c.stamina) - c.stamina));
      // A collapse (CONFIG.stamina.collapse) that began in the beat now ending is stamped with it.
      if (c.status.collapsed && c.status.collapsed.beat == null) c.status.collapsed.beat = enc.beat - 1;
      // Regeneration (R1): every beat; a share of it in a beat a blow took stamina, in full with Second Wind (or in
      // hero mode). The down and the collapsed don't regenerate.
      if (!c.status.unconscious) {
        const took = enc.struck[id] || 0;
        const struck = took > 0 && !C.rank(c, 'second_wind') && !(c.hero && CONFIG.hero && CONFIG.hero.regenWhenHit);
        const r = C.beatRegen(c, struck);
        if (r < 0) {
          c.stamina = Math.max(0, c.stamina + r);
          log(enc, `${c.name} loses ${-r} stamina to heavy armor.`);
        } else if (r > 0) {
          const before = c.stamina;
          c.stamina = Math.min(C.maxStamina(c), c.stamina + r);
          if (c.stamina > before) log(enc, `${c.name} recovers ${c.stamina - before} stamina${struck ? ' (struck: a share)' : ''}.`);
        }
      }
      // R3: a collapse runs its course; they come round with a beat's regeneration, still on the ground.
      if (C.collapsed(c) && enc.beat >= comesRoundAt(enc, c)) {
        C.comeRound(c, Math.max(1, C.beatRegen(c, false)));
        upAgain(enc, c);
        log(enc, `${c.name} comes round (${c.stamina} stamina), still on the ground.`, 'death');
      }
      const wasDown = c.status.unconscious;
      C.updateCondition(c);
      if (c.status.collapsed && c.status.collapsed.beat == null) c.status.collapsed.beat = enc.beat;
      if (c.status.dead) log(enc, `${c.name} has died.`, 'death');
      else if (c.status.unconscious && !wasDown) log(enc, `${c.name} ${downWord(c)}.`, 'death');
      if (c.status.unconscious) releaseGrapples(chars, c);
      // Webs loosen as you struggle: a layer comes off each beat.
      if (c.status.webbed && CONFIG.web && CONFIG.web.wearOff) c.status.webbed = Math.max(0, c.status.webbed - CONFIG.web.wearOff);
      // Holding someone is exhausting: pay the upkeep or let go.
      const G2 = CONFIG.grappling;
      if (C.holding(c) && G2 && G2.holdUpkeep && !c.status.unconscious) {
        const cost = G2.holdUpkeep;
        if (c.stamina > cost) {
          c.stamina -= cost;
          log(enc, `${c.name} spends ${cost} stamina holding ${chars[C.holding(c)] ? chars[C.holding(c)].name : 'their foe'}.`);
        } else {
          clearGrapple(chars, c);
          log(enc, `${c.name} is too spent to keep the hold and lets go.`, 'fizzle');
        }
      }
    }
    markDeaths(enc, chars);
    const R = CONFIG.magic && CONFIG.magic.revive;
    for (const id of enc.ids) {
      const c = chars[id];
      if (R && c && c.status.dead && c.status.diedBeat != null && !c.conjured && !c.vanished && !C.tireless(c) && enc.beat - c.status.diedBeat === R.beats + 1) log(enc, `${c.name} is beyond saving now.`, 'death');
    }
  }

  // A dying body's clock (wounds.mortal; combat-enhancement.md (git history) §10): a beat less, and dead at none, unless its mortal
  // wound was mended below mortal first (a Bandage's Medicine, a healing spell). A hero (hero mode) never dies of it.
  function dyingBeat(enc, c) {
    if (!C.isDying(c)) { c.status.dying = null; return; }
    if (c.hero) return;
    if (c.status.dying == null) c.status.dying = C.dyingBeats(c);
    c.status.dying -= 1;
    if (c.status.dying > 0) { log(enc, `${c.name} is dying (${c.status.dying} beat${c.status.dying === 1 ? '' : 's'} left).`, 'bleed'); return; }
    c.status.dead = true;
    c.status.unconscious = true;
    c.status.dying = null;
    c.status.diedBeat = enc.beat;
    log(enc, `${c.name} dies of the wound.`, 'death');
  }

  // A beat of a body's wounds: bleeding is blood lost (wounds.bleed.harm a point of bleeding, less CON's share: harm on
  // one wound of blood loss at the torso, which fills the boxes and can take the body down), and a torso wound costs
  // stamina (wounds.places.torso.stamina, by the torso's severity; pain doesn't touch it). A body already down loses
  // nothing more here: whether it bleeds out is settled when the fight ends (settleFallen).
  function beatBody(enc, c) {
    if (c.status.dead || C.tireless(c) || C.isDown(c)) return;
    const blood = C.bleedLoss(c);
    const torso = C.woundEffect(c, 'torso', 'stamina', true);
    if (torso > 0) c.stamina = Math.max(0, c.stamina - torso);
    const was = C.isActive(c);
    if (blood > 0) { C.harm(c, blood, 'torso', 'blood loss'); C.updateCondition(c); }
    if (!(blood > 0 || torso > 0)) return;
    log(enc, `${c.name} ${[blood ? `loses blood (${blood} harm)` : null, torso ? `labours with the torso wound (−${torso} stamina)` : null].filter(Boolean).join(' and ')}.${was && C.isDown(c) ? ` ${c.name} goes down.` : ''}`, 'bleed');
  }

  // The fight is over (CONFIG.wounds.bleed.survive): a body down and still bleeding is bound by its own side if one of
  // them stands, else it bleeds out unless d10 + CON reaches survive + its bleeding. Hero mode: a hero never dies.
  // A dying body (a mortal wound) first: the best Medicine of its side still standing tends it once (tendWound, the
  // wound not tended already); mended below mortal it lives, else, or with no one standing, it dies.
  async function settleFallen(enc, chars, roller) {
    const B = CONFIG.wounds.bleed;
    const standing = {};
    const medic = {};
    const medicine = (a) => C.skill(a, 'medicine') + Math.floor((C.attr(a, 'INT') + C.attr(a, 'WIS')) / 4);
    for (const id of enc.ids) {
      const a = chars[id];
      if (!a || !C.isActive(a)) continue;
      standing[a.side] = true;
      if (!a.conjured && (!medic[a.side] || medicine(a) > medicine(medic[a.side]))) medic[a.side] = a;
    }
    for (const id of enc.ids) {
      const c = chars[id];
      if (!c || !C.isDying(c) || c.conjured) continue;
      if (c.hero) continue;
      const m = medic[c.side];
      if (m) {
        C.bindWounds(c);
        const words = await tendWound(roller || (async (o) => [1 + Math.floor(Math.random() * o.sides)]), m, c);
        if (!C.isDying(c)) { c.status.dying = null; log(enc, `${m.name} tends ${c.name} where they lie${words}: they will live.`, 'defend'); continue; }
        log(enc, `${m.name} tends ${c.name}${words || ' (someone tended the wound already)'}, but cannot save them.`, 'death');
      } else log(enc, `${c.name} dies where they lie, with no one to tend the wound.`, 'death');
      c.status.dead = true;
      c.status.dying = null;
      c.status.diedBeat = enc.beat;
    }
    for (const id of enc.ids) {
      const c = chars[id];
      if (!c || !C.isDown(c) || c.conjured || !(C.bleeding(c) > 0)) continue;
      if (standing[c.side]) { C.bindWounds(c); log(enc, `The party binds ${c.name}'s wounds where they lie.`, 'defend'); continue; }
      if (c.hero) continue;
      const need = B.survive + C.bleeding(c);
      const roll = roller ? await rollDie(roller, c.id, CONFIG.maneuver.die, `${c.name}: bleeding out`, `d10 + CON ${C.attr(c, 'CON')} against ${need}`) : 1 + Math.floor(Math.random() * CONFIG.maneuver.die);
      if (roll + C.attr(c, 'CON') >= need) { C.bindWounds(c); log(enc, `${c.name}'s bleeding slows and stops (${roll} + ${C.attr(c, 'CON')} against ${need}).`, 'defend'); continue; }
      c.status.dead = true;
      c.status.diedBeat = enc.beat;
      log(enc, `${c.name} bleeds out where they lie (${roll} + ${C.attr(c, 'CON')} against ${need}).`, 'death');
    }
  }

  // Remove combat-only state from characters after an encounter.
  function cleanup(enc, chars) {
    for (const id of enc.ids) {
      const c = chars[id];
      if (!c) continue;
      // Conjured creatures and the raised dead don't outlast the fight.
      if (c.conjured) { delete chars[id]; continue; }
      // A collapse ends with the fight: they come round, winded.
      if (C.collapsed(c)) C.comeRound(c, 1);
      c.status.collapsed = null;
      c.status.dying = null;
      c.status.prone = false;
      c.status.grapple = null;
      c.status.webbed = 0;
      // Diseases and the like outlast the fight; everything else ends with it.
      c.status.conds = (c.status.conds || []).filter((x) => (CONFIG.conditions[x.key] || {}).persist);
      if (c.charmed) { c.side = c.charmed.side; c.control = c.charmed.control; delete c.charmed; }
      // Weapons on the ground are gathered up after the fight.
      if (c.status.dropped.length || c.wield == null) {
        c.status.dropped = [];
        if (c.wield == null) c.wield = primaryWeaponId(c) || (c.weapons[0] ? c.weapons[0].id : null);
      }
    }
  }

  // ---- What a blow will likely do (the AI reads it; not shown on screen) -------------------
  // The rolls applyHit makes, as a distribution rather than one throw: the contest's margin (given), where it lands
  // (the location roll, a gap found at a high margin) and the cut that carries on. Each landed blow is computeHit at
  // that place and margin; nothing here is a second model of the blow, only its dice laid out. The shock check is
  // left as a chance (sumOutcomes). Returns [{ p, wounds: [{place, sev, bleed}], stamina, vital, way, wear }].
  function hitOutcomes(attacker, target, option, flags, margins) {
    const out = new Map();
    const add = (o) => {
      const k = o.wounds.map((w) => `${w.place}${w.sev}b${w.bleed}`).join(',') + '|' + o.stamina + '|' + o.vital + '|' + o.way;
      const x = out.get(k);
      if (x) { x.p += o.p; x.wear += o.wear; } else out.set(k, o);
    };
    const f = Object.assign({}, flags, { margins: margins || flags.margins });
    const memo = new Map();
    for (const b of blowBranches(attacker, target, option, f)) {
      if (!(b.w > 0)) continue;
      let h = computeHit(attacker, target, option, Object.assign({}, flags, { location: b.loc || undefined, margin: b.m, memo }));
      const into = carryInto(target, h);
      const c = into ? carryHit(attacker, target, option, h, into, b.m) : null;
      if (c) {
        h = Object.assign({}, h, { cut: CONFIG.locations.carry.limb });
        h.pts = h.point + h.cut + h.crush;
        woundOutcome(target, option, h, h.location);
      }
      const wounds = [h, c].filter((x) => x && x.sev > 0).map((x) => ({ place: x.location || 'torso', sev: x.sev, bleed: x.bleed || 0 }));
      const wear = (h.armored && h.piece ? h.durLoss || 0 : 0) + (c && c.armored && c.piece ? c.durLoss || 0 : 0);
      const stamina = C.tireless(target) ? 0 : (h.winding || 0) + (c ? c.winding || 0 : 0) + (h.stamina || 0);
      add({ p: b.w, wounds, stamina, vital: !!(h.vital || (c && c.vital)), way: h.pierce || null, wear: b.w * wear });
    }
    return Array.from(out.values());
  }

  // One outcome's wounds on this body, in applyHit's order: the chance it goes down (the boxes, a place that drops
  // it, a shock check failed), and whether a body already down is killed (any wound: hero mode, never).
  function outcomeDown(target, wounds) {
    if (!wounds.length || target.status.dead) return { down: 0, kill: 0 };
    if (C.isDown(target)) return { down: 1, kill: target.hero ? 0 : 1 };
    let load = C.woundLoad(target), up = 1;
    for (const w of wounds) {
      const P = CONFIG.wounds.places[w.place] || {};
      // A wound that kills outright (a mortal head wound, a destroyed torso).
      if (killsAt(target, w.place, w.sev)) return { down: 1, kill: target.hero ? 0 : 1 };
      if (load + Math.min(3, w.sev) >= C.boxes(target) || (P.down != null && w.sev >= P.down) || w.sev >= C.mortalSev()) { up = 0; break; }
      if (w.sev === 3 && !C.tireless(target)) up *= 1 - Math.max(0, Math.min(1, (CONFIG.wounds.shock - C.attr(target, 'CON') - 1) / CONFIG.maneuver.die));
      load += Math.min(3, w.sev);
    }
    // A tireless body that goes down is broken past use.
    return { down: 1 - up, kill: C.tireless(target) ? 1 - up : 0 };
  }

  // What the outcomes add up to on this target: sev (the chance of each severity of the worst wound the blow leaves,
  // 0 to 5), the expected bleeding and stamina (winding), wear, the chances of a vital wound, of putting them down
  // (wounds), of a collapse (stamina gone, standing), of dropping them (either) and of a kill; through and turned: the
  // chances a point gets through the armor or is turned (null for a blow with no point against armor); places: the
  // chance a wound lands at each place.
  function sumOutcomes(target, list) {
    const res = { sev: new Array(CONFIG.wounds.severity.length + 1).fill(0), sevMean: 0, bleed: 0, stamina: 0, wear: 0, vital: 0, down: 0, collapse: 0, drop: 0, kill: 0, places: {}, through: null, turned: null };
    const out = !C.isActive(target);
    for (const o of list) {
      const worst = o.wounds.reduce((m, w) => Math.max(m, w.sev), 0);
      res.sev[worst] += o.p;
      res.sevMean += o.p * worst;
      for (const w of o.wounds) { res.bleed += o.p * w.bleed; res.places[w.place] = (res.places[w.place] || 0) + o.p; }
      res.stamina += o.p * Math.min(Math.max(0, target.stamina), o.stamina);
      res.wear += o.wear;
      if (o.vital) res.vital += o.p;
      if (o.way) { res[o.way] = (res[o.way] || 0) + o.p; }
      const d = outcomeDown(target, o.wounds);
      res.kill += o.p * d.kill;
      if (!C.isDown(target)) res.down += o.p * d.down;
      if (out) continue;
      const winded = !C.tireless(target) && target.stamina - o.stamina <= 0 ? 1 - d.down : 0;
      res.collapse += o.p * winded;
      res.drop += o.p * (d.down + winded);
    }
    const r9 = (x) => Math.round(x * 1e9) / 1e9;
    res.sev = res.sev.map(r9);
    for (const k of ['sevMean', 'bleed', 'stamina', 'down', 'collapse', 'drop', 'kill']) res[k] = r9(res[k]);
    return res;
  }

  // Run fn with a fighter's stamina set to s for the moment (what paying for an action leaves them).
  function withStamina(c, s, fn) {
    const keep = c.stamina;
    c.stamina = s;
    try { return fn(); } finally { c.stamina = keep; }
  }

  // What a fighter's stamina is after paying `cost` (payStamina): taken spent, down to 1.
  function afterPaying(c, cost) {
    if (!cost || C.tireless(c)) return c.stamina;
    if (isSpent(c, cost)) return Math.min(c.stamina, 1);
    return canPay(c, cost) ? c.stamina - cost : c.stamina;
  }

  // foresee(attacker, target, option, { enc, chars, distance }): what the attacker's character could know of this
  // blow, from what it can see of the target: the shield and weapon in hand, the armor, whether they are prone, held
  // or down, their stamina, their clock (the timeline is in plain sight); not feats that don't show (Living Fortress,
  // Untouchable, Roll With It).
  //   ticks, lead: the blow's cost and how long before it lands; lands (the tick); after: how far ahead of now the
  //        attacker's clock will be, and react: whether they could still react then (CONFIG.clock.overreach);
  //   open: the target can't react when it lands (too far ahead of it), so it lands undefended.
  // Returns null for a blow that does no harm by these rules (rust, web), else
  //   hit: on a blow nobody defends: sumOutcomes' sev (the chance of each severity, 0–5), sevMean, bleed, stamina,
  //        wear (armor durability), places, and the chances vital, down, collapse, drop, kill, through, turned;
  //        margins [{m, p}] (the contest against the passive number);
  //   defences: each the target could put up: { kind, name, odds (theirs, to stop it), ap, stamina, spent, absorb
  //        (stamina a stopped blow still takes), carry (share that beats through a parry), shieldBreak, margins (the
  //        blow's, given that it beats this defence), failed (what lands then), through (what gets past a successful
  //        one), drop, kill (overall, if they choose it) };
  //   best: the defence they are likeliest to stop it with (or null: none); lands: the chance it beats that one (1
  //   with none); drop, downP (down from wounds), kill: overall against that defence; down: the target is out now.
  // The attacker pays for the blow before it lands (payStamina), so vigor and a spent blow are as they will be.
  function foresee(attacker, target, option, ctx) {
    ctx = ctx || {};
    if (!attacker || !target || !option || option.rust || option.web) return null;
    if (option.spell && !option.damage && !option.spell.magnitude) return null;
    const enc = ctx.enc || null;
    const clockOn = !!(enc && enc.clock && enc.clock[target.id] != null);
    const lead = option.lead || 0, ticks = option.ticks || 0;
    const landsAt = enc && enc.now != null ? enc.now + lead : lead;
    const targetAhead = clockOn ? Math.max(0, readyAt(enc, target.id) - landsAt) : 0;
    const open = clockOn && targetAhead > CONFIG.clock.overreach;
    const timing = { ticks, lead, lands: landsAt, after: ticks - lead, react: ticks <= CONFIG.clock.overreach, targetAhead, open };
    const distance = ctx.distance != null ? ctx.distance : enc && enc.pos[attacker.id] && enc.pos[target.id] ? dist(enc.pos[attacker.id], enc.pos[target.id]) : (option.minRange || 1) + (option.closePenalty ? 1 : 0);
    let o = option;
    if (o.stamina && !C.tireless(attacker) && !o.spent && isSpent(attacker, o.stamina)) o = Object.assign({}, o, { spent: true });
    const paid = afterPaying(attacker, option.stamina);
    return withStamina(attacker, paid, () => {
      const flags = { distance, enc };
      const margins = marginsUndefended(attacker, target, o, enc);
      const hit = withStamina(target, target.stamina, () => sumOutcomes(target, hitOutcomes(attacker, target, o, flags, margins)));
      hit.margins = margins;
      const motion = o.motion;
      const decl = { type: 'strike', option: o, actor: attacker.id, target: target.id };
      const chars = Object.assign({}, ctx.chars || {}, { [attacker.id]: attacker, [target.id]: target });
      const defences = [];
      if (C.isActive(target) && !C.isPinned(target) && !open) {
        for (const kind of DEFENSE_TYPES) {
          if (kind === 'offParry' && !C.offhandWeapon(target)) continue;
          if (defenseUnavailable(target, kind, decl, chars, enc)) continue;
          if (enc && ctx.chars && conditionForbids(enc, chars, target, { type: kind, target: attacker.id })) continue;
          defences.push(defenceOutlook(attacker, target, o, kind, motion, enc, flags, hit));
        }
      }
      let best = null;
      for (const d of defences) if (!best || d.odds > best.odds + 1e-9 || (Math.abs(d.odds - best.odds) < 1e-9 && d.ticks < best.ticks)) best = d;
      return {
        option: o, distance, spent: !!o.spent, hit, defences, flank: enc ? flanked(enc, target, attacker) : 0, timing,
        best: best ? best.kind : null,
        lands: best ? 1 - best.odds : 1,
        drop: best ? best.drop : hit.drop,
        downP: best ? best.downP : hit.down,
        kill: best ? best.kill : hit.kill,
        down: !C.isActive(target),
      };
    });
  }

  // One defence against this blow: its odds, its cost, and what the blow does if it fails (after the defender has paid
  // for it, at the margins that beat it) or if it holds (a stopped blow jars them; a heavy swing beats through a parry;
  // a Powerful blow drives through a shield, or breaks it: at the margins that held).
  function defenceOutlook(attacker, target, o, kind, motion, enc, flags, open) {
    const cost = C.actionCost(target, kind);
    const spent = isSpent(target, cost.stamina);
    const extra = spent ? -(CONFIG.stamina.spent.defense || 0) : 0;
    const odds = defenseOdds(target, kind, motion, attacker, o, extra, enc);
    const n = defenseNumbers(target, kind, motion, attacker, o, enc);
    n.bonus += extra;
    const fail = n.opposed ? marginDist(n, 'fail') : open.margins;
    const hold = n.opposed ? marginDist(n, 'hold') : open.margins;
    const s0 = afterPaying(target, cost.stamina);
    const failed = withStamina(target, s0, () => sumOutcomes(target, hitOutcomes(attacker, target, o, flags, fail)));
    const share = CONFIG.defense.absorb && CONFIG.defense.absorb[kind];
    const absorb = share && !C.tireless(target) ? Math.min(Math.max(0, s0), Math.round(blowForce(o) * share)) : 0;
    const s1 = s0 - absorb;
    let through = null, carry = 0, shieldBreak = 0;
    if (kind === 'parry' || kind === 'offParry') {
      carry = parryCarryShare(target, kind, o);
      if (carry > 0 && o.damage.some((x) => Math.floor(x * carry) > 0)) {
        const co = Object.assign({}, o, { damage: o.damage.map((x) => Math.floor(x * carry)), punch: (o.punch || 0) * carry });
        through = withStamina(target, s1, () => sumOutcomes(target, hitOutcomes(attacker, target, co, flags, hold)));
      }
    }
    if (kind === 'block' && target.shield) {
      const ss = Items.shieldStats(target.shield);
      let force = blowForce(o);
      if (C.rank(attacker, 'shield_breaker')) force *= 2;
      const power = (CONFIG.powerModes || []).includes(o.mode) || o.shieldCrush;
      const weapon = o.weaponType ? WEAPONS[o.weaponType] : null;
      const blade = weaponItem(attacker, o);
      const mat = blade ? Items.weaponMaterial(blade) : weapon && weapon.material;
      if (power && weapon && mat && !ss.unbreakable && Items.hardness(mat) >= Items.hardness(target.shield.material)) shieldBreak = 1;
      else if (force > ss.threshold) shieldBreak = Math.min(100, (force - ss.threshold) * CONFIG.shieldBreakPerPoint) / 100;
      if (power && CONFIG.powerPushThrough && force > ss.threshold) {
        const excess = Math.round((force - ss.threshold) / (C.rank(attacker, 'shield_breaker') ? 2 : 1));
        const push = { kind: 'strike', motion: 'swing', weaponType: o.weaponType, damage: [0, 0, excess], label: 'push-through' };
        through = withStamina(target, s1, () => sumOutcomes(target, hitOutcomes(attacker, target, push, { enc }, hold)));
      }
    }
    // Stopped, it may still knock the last of their stamina out of them.
    const jarred = !C.tireless(target) && s1 <= 0 && target.stamina > 0 ? 1 : 0;
    const held = through ? { drop: Math.max(jarred, through.drop), kill: through.kill, down: through.down } : { drop: jarred, kill: 0, down: 0 };
    return {
      kind, name: ACTIONS[kind].name, odds, ticks: cost.ticks, stamina: cost.stamina, spent, absorb, carry, shieldBreak, margins: fail, failed, through,
      drop: (1 - odds) * failed.drop + odds * held.drop,
      downP: (1 - odds) * failed.down + odds * held.down,
      kill: (1 - odds) * failed.kill + odds * held.kill,
    };
  }

  G.Combat = {
    foresee, hitOutcomes, sumOutcomes, outcomeDown,
    foeSquares, fearSource, fleeSteps, mustFlee,
    unseenBy, litAt, strikeEffects, conditionForbids, ATTACK_TYPES, DEFENSE_TYPES, shoveReach, log, rollDie, castSpell, knockDown, stability, releaseAll: clearGrapple,
    createEncounter, autoPlace, begin, enter, upAgain, currentActor, legalActions, act, validate, submit, describeDecl, describeAction, defenseOptions, coverOptions, opportunityOptions,
    readyAt, ahead, canReact, pushClock, spoil, beat, nextChooser, byClock, waitEnd,
    vitalLower, vitalThreshold, pierceNeed, marginDist, marginsUndefended, passiveNumber, passiveKey, worstBeside, woundOutcome, downChance, needsShock, settleFallen, projectedPos, dist, steps, flanked, flankerAt, flankedAt, threatens, comesRoundAt, collapseBeats, isSpent, canPay, defenseOdds, parryCarryShare, leverage, skillEdge, feintScore, readScore, blowForce, aimPenalty, aimGuarded, aimOpen, knockdownOdds, opposedOdds, shoveOdds, defenseUnavailable, computeHit, passesThrough, sweeps, sweepTarget, sweepForce, applyHit, resolveAction, beatBodies, cleanup, linkOf, grappleScore, breakScore, GRAPPLE_STEPS,
  };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
