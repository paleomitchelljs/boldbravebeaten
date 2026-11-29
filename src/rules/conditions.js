/*
 * Conditions (PROVISIONAL): timed effects on a character — slowed, rooted, burning, hasted…
 *
 * c.status.conds is a list of { key, beats, mag, src }. What each key does lives in
 * CONFIG.conditions:
 *   ticks     ticks added to every action per magnitude (slowed +2, hasted −2)
 *   attrs     combat attribute changes per magnitude, e.g. { DEX: -1, SPD: -1 }
 *   mit       mitigation per magnitude, e.g. { B: 2 }, also for the unarmored
 *   dot       loss at each beat per magnitude, e.g. { CON: 1 } or { stamina: 2 }
 *   regen     stamina regeneration per magnitude
 *   noMove    can't move (rooted); `breakAttr` is what breaks free (the Break free action)
 *   freedom   ignores difficult ground, slick ice and roots
 *   kindled   the bearer's melee blows set the target burning
 *   resist    damage keyword multipliers, as on a monster or gear (a frost ward: { fire: 0.5 })
 *   moveMult  × squares per move (chilled: 0.5); stagger: ticks on the bearer's clock at once when it lands (stunned)
 *   noAct     no actions at all (mesmerized, paralyzed); helpless: blows find the gaps as on the pinned
 *   unseen    can't be picked out beyond arm's reach; ends when the bearer attacks
 * A condition lasts `beats` beats (CONFIG.clock.beat): it counts down at each beat, so one given 1 lasts until the
 * next beat. Applying one that is already there keeps the longer
 * duration and the larger magnitude.
 */
(function (G) {
  'use strict';
  const CONFIG = G.CONFIG;

  function defs() {
    return CONFIG.conditions || {};
  }

  function list(c) {
    return (c.status && c.status.conds) || [];
  }

  function get(c, key) {
    return list(c).find((x) => x.key === key) || null;
  }

  function has(c, key) {
    return !!get(c, key);
  }

  // A condition's damage keyword (C.damageMult): its `type`, or mind for one the will resists. Immune to that: no condition.
  function typeOf(key) {
    const d = defs()[key] || {};
    return d.type || (d.resistedBy === 'WIL' ? 'mind' : null);
  }

  function add(c, key, opts) {
    if (!defs()[key]) return null;
    if (G.Character && G.Character.damageMult(c, typeOf(key)) === 0) return null;
    opts = opts || {};
    const conds = c.status.conds || (c.status.conds = []);
    const cur = conds.find((x) => x.key === key);
    const beats = opts.beats || 1, mag = opts.mag || 1;
    // Extra details some conditions carry: vs (whom it concerns), kind (a ward's kind), pool.
    const extra = {};
    for (const k of ['vs', 'kind', 'pool', 'truth', 'note']) if (opts[k] != null) extra[k] = opts[k];
    if (cur) {
      cur.beats = Math.max(cur.beats, beats);
      cur.mag = Math.max(cur.mag, mag);
      Object.assign(cur, extra);
      clamp(c);
      return cur;
    }
    const n = Object.assign({ key, beats, mag, src: opts.src || null }, extra);
    conds.push(n);
    clamp(c);
    return n;
  }

  function remove(c, key) {
    if (c.status && c.status.conds) c.status.conds = c.status.conds.filter((x) => x.key !== key);
    clamp(c);
  }

  // A condition that moves STR, DEX or SPD moves maximum stamina (it reads current attributes): current stamina never
  // stands above it, and is not raised when the maximum rises (archive/docs/melee/history/REVIEW.md §2.3, settled in step 3).
  function clamp(c) {
    if (G.Character && G.Character.clampStamina && c && c.base) G.Character.clampStamina(c);
  }

  function sum(c, field, sub, keep) {
    let t = 0;
    for (const x of list(c)) {
      const d = defs()[x.key];
      if (!d || d[field] == null || (keep && !keep(d))) continue;
      t += (sub ? d[field][sub] || 0 : d[field]) * x.mag;
    }
    return t;
  }

  // Ticks, regeneration, squares per move and flags are read through G.Effects with traits and gear.
  const attrMod = (c, a) => sum(c, 'attrs', a);
  // Protection that isn't armor; a vsUndead one (a spirit shield) only against an undead attacker.
  const mitigation = (c, k, attacker) => sum(c, 'mit', k, (d) => !d.vsUndead || !!(attacker && G.Effects.has(attacker, 'undead')));
  const canMove = (c) => !G.Effects.has(c, 'noMove');
  // The condition that makes the bearer afraid of its source (fearOf), if any.
  const fear = (c) => list(c).find((x) => (defs()[x.key] || {}).fearOf) || null;

  // A beat: damage over time, then every condition counts down a beat.
  function beat(c) {
    const lines = [];
    const conds = list(c);
    if (!conds.length) return lines;
    for (const x of conds) {
      const d = defs()[x.key];
      if (!d || !d.dot) continue;
      for (const [what, per] of Object.entries(d.dot)) {
        const amt = per * x.mag;
        if (!amt) continue;
        // harm: points on one wound of the condition's kind at the torso (a burn, poison, withering: Character.harm).
        if (what === 'stamina') c.stamina = Math.max(0, c.stamina - amt);
        else G.Character.harm(c, amt, 'torso', d.type || x.key);
        lines.push(`${d.name} costs ${c.name} ${amt} ${what === 'stamina' ? 'stamina' : 'harm'}.`);
      }
    }
    for (const x of conds) x.beats -= 1;
    const gone = conds.filter((x) => x.beats <= 0).map((x) => (defs()[x.key] || {}).name || x.key);
    c.status.conds = conds.filter((x) => x.beats > 0);
    clamp(c);
    if (gone.length) lines.push(`${c.name}: ${gone.join(', ')} wears off.`);
    return lines;
  }

  // Short labels for the roster.
  function labels(c) {
    return list(c).map((x) => `${(defs()[x.key] || {}).name || x.key}${x.kind ? ': ' + x.kind : ''}${x.pool != null ? ' ' + x.pool : x.mag > 1 ? ' ' + x.mag : ''} (${x.beats})`);
  }

  G.Conditions = { list, get, has, add, typeOf, remove, attrMod, mitigation, canMove, fear, beat, labels };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
