// Crossing from one open-world place into the next keeps the map view and the party's line (the user, 2026-12-12).
const test = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./fakedom.js');
fake.install();
const B = require('./legacy.js');
for (const f of ['ui/dom', 'ui/dice', 'ui/views/roster', 'ui/views/battle', 'ui/game/art', 'ui/game/icons', 'ui/game/sprites', 'ui/game/tilemap', 'ui/game/mapview', 'ui/game/bits', 'ui/game/feattree', 'ui/game/game', 'ui/game/overlays', 'ui/game/charsheet',
  'ui/game/screens/title', 'ui/game/screens/create', 'ui/game/screens/town', 'ui/game/screens/explore', 'ui/game/screens/parley', 'ui/game/screens/battle']) require('../src/' + f + '.js');
const { UI, World, Explore, Rand } = B;
const Game = UI.Game;

test('ui: crossing into the next open-world place keeps the view; the party and its trail move by a place', () => {
  Rand.seed(3);
  Game.newGame(World.presetParty());
  const w = Game.world;
  // A way east off bz_7_2's edge.
  const g = Explore.grid('bz_7_2');
  let y = -1;
  for (let k = 0; k < g.h && y < 0; k++) { const d = g.legend[g.rows[k][g.w - 1]]; if (d && Explore.edgeWay('bz_7_2', g.w - 1, k)) y = k; }
  assert.ok(y >= 0, 'bz_7_2 has a way east');
  Explore.enter(w, 'bz_7_2', { x: g.w - 1, y });
  Game.go('explore');
  const mv = Game.ui.mv;
  Game.ui.trail = [{ x: g.w - 2, y }, { x: g.w - 3, y }];
  w.explore.dir = 1; w.explore.sneak = true;
  const def = g.legend[g.rows[y][g.w - 1]];
  Game.error = null;
  Game.takeStairs(def, { cross: true });
  assert.equal(Game.error, null);
  assert.notEqual(w.place, 'bz_7_2');
  assert.equal(Game.ui.mv, mv, 'the same view');
  assert.deepEqual(Game.ui.trail, [{ x: -1, y }, { x: -2, y }, { x: -3, y }], 'the square just left, then the trail, one place west');
  assert.equal(w.explore.x, 0);
  assert.equal(w.explore.dir, 1, 'still facing east');
  assert.equal(w.explore.sneak, true, 'still sneaking');
});

test('ui: through a door into another place the line starts again (no followers at the old place\'s squares)', () => {
  Rand.seed(3);
  Game.newGame(World.presetParty());
  const w = Game.world;
  const g = Explore.grid('bz_7_5');
  Explore.enter(w, 'bz_7_5', { x: 10, y: 10 });
  Game.go('explore');
  Game.ui.trail = [{ x: 9, y: 10 }, { x: 8, y: 10 }];
  const def = Object.values(g.legend).find((d) => d.kind === 'stairs' && d.to === 'nb_catacombs');
  Game.error = null;
  Game.takeStairs(def);
  assert.equal(Game.error, null);
  assert.equal(w.place, 'nb_catacombs');
  assert.deepEqual(Game.ui.trail, [], 'a fresh line');
});
