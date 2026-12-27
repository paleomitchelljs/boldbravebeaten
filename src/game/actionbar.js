/*
 * The action bar (docs/melee/ACTION-BAR.md, ruled A1-A8 2026-12-19): a hero's own slots, each a ref resolved every
 * turn against what the hero can do (the battle pane, src/ui/views/battle.js). Only refs are stored (c.bar); a ref
 * that resolves to nothing shows hollow, so a planned bar survives a respec. No DOM.
 *
 *   motion:<thrust|swing|shoot>   the weapon chosen in the pane's chips, in the Quick/Powerful mode the toggles set
 *   action:<type>          data ACTIONS: kick, shieldBash, shove, bait, rally, bandage...
 *   spell:<id>             spells.yaml
 *   item:<good>            Drink of that good
 *   group:<thrust|swing|shoot|cast|maneuver|gear|other>   the list today's bar opens
 *   move
 */
(function (G) {
  'use strict';
  const SLOTS = 10;
  const GROUPS = ['thrust', 'swing', 'shoot', 'cast', 'maneuver', 'gear', 'other'];
  const MOTIONS = ['thrust', 'swing', 'shoot'];
  // A two-handed swing is the Swing of a weapon held in both hands.
  const blowOf = (m) => (m === 'twoHanded' ? 'swing' : m);
  // Reactions and the clock's own steps are not set on the bar (Wait sits under it; reactions are orders).
  const NOT_ON_BAR = ['parry', 'offParry', 'dodge', 'block', 'move', 'wait', 'ready'];
  // Today's 8 buttons (the Classic preset), in their order.
  const CLASSIC = ['group:thrust', 'group:swing', 'group:shoot', 'group:cast', 'group:maneuver', 'group:gear', 'group:other', 'move'];
  // Who reaches the bar: every legal action through a group or move, whatever else the default holds.
  const ESSENTIAL = ['group:maneuver', 'group:gear', 'group:other', 'move'];

  const D = () => G.DATA;
  const parse = (ref) => {
    if (!ref) return null;
    if (ref === 'move') return { kind: 'move', id: 'move' };
    const i = ref.indexOf(':');
    return i < 0 ? null : { kind: ref.slice(0, i), id: ref.slice(i + 1) };
  };
  const pad = (list) => list.slice(0, SLOTS).concat(Array(Math.max(0, SLOTS - list.length)).fill(null));

  const weaponsOf = (c) => (c.weapons || []).map((w) => D().WEAPONS[w.type]).filter(Boolean);
  const wielded = (c) => { const w = (c.weapons || []).find((x) => x.id === c.wield) || (c.weapons || [])[0]; return w && D().WEAPONS[w.type]; };
  const knowsSpells = (c) => (c.spells || []).length > 0;

  // The bar a hero starts with (A: from the kit): the main weapon's motions, a bow's shot, the first spells and Cast,
  // then shove, trip, bait while there is room, and the groups and Move last so every action stays in reach.
  function defaultBar(c) {
    const specific = [];
    const add = (r) => { if (r && !specific.includes(r)) specific.push(r); };
    const main = wielded(c);
    for (const m of (main && main.motions) || []) if (MOTIONS.includes(blowOf(m))) add('motion:' + blowOf(m));
    if (weaponsOf(c).some((w) => (w.motions || []).includes('shoot'))) add('motion:shoot');
    if (c.shield) add('action:shieldBash');
    const tail = ESSENTIAL.slice();
    if (knowsSpells(c)) {
      for (const s of (c.spells || []).slice(0, 3)) add('spell:' + s);
      tail.unshift('group:cast');
    }
    for (const r of ['action:shove', 'action:trip', 'action:bait', 'action:kick']) if (specific.length + tail.length < SLOTS) add(r);
    return pad(specific.slice(0, SLOTS - tail.length).concat(tail));
  }

  const PRESETS = { default: (c) => defaultBar(c), classic: () => pad(CLASSIC), empty: () => pad([]) };
  function preset(c, name) { return (PRESETS[name] || PRESETS.default)(c); }
  // The hero's bar: their own, or the default from their kit.
  function barOf(c) { return Array.isArray(c.bar) ? pad(c.bar) : defaultBar(c); }
  function set(c, i, ref) {
    if (i < 0 || i >= SLOTS) return;
    const b = barOf(c).slice();
    b[i] = ref || null;
    c.bar = b;
  }
  function usePreset(c, name) { c.bar = preset(c, name); }

  // Everything a hero might set, grouped as the symbols' tints (ACTION-BAR.md "Symbols"). `goods`: pack counts, for
  // the drinks carried.
  function palette(c, goods) {
    const A = D().ACTIONS || {};
    const kind = (t) => (['kick', 'punch', 'shieldBash', 'shove', 'trip', 'disarm', 'clinch', 'grapple', 'pin', 'throw', 'break', 'release', 'tearFree'].includes(t) ? 'body'
      : ['bait', 'readIntent', 'demoralize', 'nameWeakness', 'feign', 'vanish'].includes(t) ? 'wits'
      : ['rally', 'command', 'rouse'].includes(t) ? 'lead' : 'self');
    const motions = MOTIONS.filter((m) => weaponsOf(c).some((w) => (w.motions || []).map(blowOf).includes(m)));
    const out = { blow: motions.map((m) => 'motion:' + m), body: [], wits: [], lead: [], self: ['move'], spell: [], group: GROUPS.map((g) => 'group:' + g) };
    for (const t of Object.keys(A)) if (!NOT_ON_BAR.includes(t)) out[kind(t)].push('action:' + t);
    for (const s of c.spells || []) out.spell.push('spell:' + s);
    for (const [g, n] of Object.entries(goods || {})) { const d = G.World && G.World.goodDef ? G.World.goodDef(g) : null; if (n > 0 && d && d.kind === 'potion') out.self.push('item:' + g); }
    return out;
  }

  G.ActionBar = { SLOTS, GROUPS, MOTIONS, CLASSIC, ESSENTIAL, parse, defaultBar, preset, barOf, set, usePreset, palette };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
