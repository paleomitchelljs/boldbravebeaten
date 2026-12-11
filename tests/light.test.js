// Light and vision (rules.yaml game.vision; the user, 2026-12-09): carried light under a roof, map lights, lit places.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { World, Explore } = B;

const seen = (w) => B.World.mapState(w, w.place).seen;

test('a new party carries torches; the best carried light sets the circle, none leaves the dark', () => {
  const w = World.create(World.presetParty(), { log: false });
  assert.ok(w.pack.goods.torch > 0, 'start.yaml goods');
  assert.equal(Explore.lightRadius(w), 5);
  World.addGood(w, 'lantern', 1);
  assert.equal(Explore.lightRadius(w), 7);
  w.pack.goods = {};
  assert.equal(Explore.lightRadius(w), B.CONFIG.game.vision.dark);
});

test('map lights: a brazier lights its room, seen from the dark past the party\'s own light', () => {
  const w = World.create(World.presetParty(), { log: false });
  w.pack.goods = {};
  const L = Explore.lights('karvar_shrines');
  assert.ok(L.some((l) => l.x === 12 && l.y === 16 && l.r === 4), 'the brazier (vision.lights by sprite)');
  Explore.enter(w, 'karvar_shrines', { x: 12, y: 18 });
  assert.ok(seen(w)['12,13'], 'four squares off, inside the brazier\'s light');
  assert.ok(!seen(w)['3,17'], 'dark side of the hall: unseen');
});

test('lava lights; a place lit throughout and the open world have no circle', () => {
  assert.ok(Explore.lights('ember_hall').some((l) => l.ground), 'lava squares are lights');
  const w = World.create(World.presetParty(), { log: false });
  Explore.enter(w, 'orc_castle', '<');
  assert.ok(Explore.litThroughout(w), 'look.lit');
  assert.ok(Object.keys(seen(w)).length > 100);
});
