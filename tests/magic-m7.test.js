// Magic overhaul M7 (docs/magic/OVERHAUL.md): runes, ward zones and circles laid on the map.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load');
const { World, Town, Battle, Rand, Magic, Conditions, Explore } = B;

// A party out on the overworld at the start town's square.
function onMap() {
  Rand.seed(5);
  const w = World.create(World.presetParty(), { log: false });
  Explore.enter(w, 'temple_sewer', 'G');
  w.explore.x = 12; w.explore.y = 12;
  for (const g of ['salt', 'clay']) World.addGood(w, g, 10);
  World.addGood(w, 'silverDust', 4);
  return w;
}

test('M7: laying needs the feat and a prep of the shape; it lasts a day', () => {
  const w = onMap();
  const [a] = World.party(w);
  a.spells = ['glyph_fire', 'shield']; a.preps = {}; Magic.addPrep(a, 'glyph_fire', 0, 1); Magic.addPrep(a, 'shield', 0, 1);
  assert.equal(Town.lay(w, a, 'rune', 'glyph_fire').ok, false, 'needs Trap Runes');
  a.feats.trap_runes = 1; a.feats.warding = 1;
  assert.equal(Town.lay(w, a, 'rune', 'shield').ok, false, 'a shield is no rune');
  const r = Town.lay(w, a, 'rune', 'glyph_fire');
  assert.ok(r.ok, r.reason);
  assert.equal(Magic.prepCount(a, 'glyph_fire'), 0, 'the prep is spent');
  assert.ok(Town.lay(w, a, 'ward', 'shield').ok);
  assert.equal(Town.laidHere(w).length, 2);
  World.advance(w, B.CONFIG.magic.lay.lasts + 1);
  assert.equal(Town.laidHere(w).length, 0, 'gone after a day');
});

test('M7: a fight on the spot: the rune lies hidden, the ward zone wards, the circle is remembered', () => {
  const w = onMap();
  const [a] = World.party(w);
  a.spells = ['glyph_fire', 'shield']; a.preps = {}; Magic.addPrep(a, 'glyph_fire', 0, 1); Magic.addPrep(a, 'shield', 0, 1);
  a.feats.trap_runes = 1; a.feats.warding = 1; a.feats.summoning_circle = 1;
  assert.ok(Town.lay(w, a, 'rune', 'glyph_fire').ok);
  assert.ok(Town.lay(w, a, 'ward', 'shield').ok);
  const c = Town.lay(w, a, 'summoning', null);
  assert.ok(c.ok, c.reason);
  Battle.start(w, { foes: [{ monster: 'wolf' }] }, { ctx: { x: 14, y: 12 } });
  const enc = w.battle.enc;
  assert.ok(w.battle.arena, 'a map arena');
  assert.ok(B.Terrain.all(enc).some((t) => t.f.kind === 'rune' && t.f.laid), 'the rune is on its square');
  assert.ok(enc.circles.some((q) => q.kind === 'summoning'), 'the circle');
  assert.ok(World.party(w).some((m) => Conditions.get(m, 'warded')), 'someone stands in the ward zone');
});

test('M7: a binding circle roots an outsider standing in it as a fight starts', () => {
  const w = onMap();
  const [a] = World.party(w);
  a.feats.binding_circle = 1;
  w.explore.x = 14; w.explore.y = 12;
  assert.ok(Town.lay(w, a, 'binding', null).ok);
  w.explore.x = 12;
  Battle.start(w, { foes: [{ monster: 'fireSprite' }] }, { ctx: { x: 14, y: 12 } });
  const foe = Object.values(w.battle.foes)[0];
  const at = w.battle.enc.pos[foe.id], A = w.battle.arena;
  const inside = B.Combat.dist(at, { x: 14 - A.ox, y: 12 - A.oy }) <= B.CONFIG.magic.lay.kinds.binding.radius;
  assert.equal(!!Conditions.get(foe, 'rooted'), inside);
});
