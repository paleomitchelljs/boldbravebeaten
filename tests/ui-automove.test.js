// Auto move (the user, 2026-12-20): with it on, a direction walks that way until another direction, auto move off, or
// something stops the walk.
const test = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./fakedom.js');
fake.install();
const B = require('./legacy.js');
for (const f of ['ui/dom', 'ui/dice', 'ui/views/roster', 'ui/views/battle', 'ui/game/art', 'ui/game/icons', 'ui/game/sprites', 'ui/game/tilemap', 'ui/game/mapview', 'ui/game/bits', 'ui/game/feattree', 'ui/game/game', 'ui/game/overlays', 'ui/game/charsheet',
  'ui/game/screens/title', 'ui/game/screens/create', 'ui/game/screens/town', 'ui/game/screens/explore', 'ui/game/screens/parley', 'ui/game/screens/battle']) require('../src/' + f + '.js');
const { UI, World, Explore, Rand } = B;
const Game = UI.Game;
const A = UI.ExploreActions;
// The mock clock runs one chained timeout a tick: advance in steps.
const wait = (t, ms) => { for (let i = 0; i < ms; i += 20) t.mock.timers.tick(20); };

// An open run of walkable squares east of a start, in a quiet place.
function start() {
  Rand.seed(5);
  Game.newGame(World.presetParty());
  const w = Game.world;
  const GR = B.CONFIG.game.ground;
  const open = (c) => GR[c] && GR[c].walk !== false && !GR[c].wall && !GR[c].fight;
  for (const id of ['bz_7_3', 'bz_7_4', 'bz_8_4', 'bz_6_3']) {
    const g = Explore.grid(id);
    for (let y = 5; y < g.h - 5; y++) for (let x = 12; x < g.w - 12; x++) {
      if ([...Array(15)].every((_, k) => open(g.rows[y][x - 7 + k]) && !g.legend[g.rows[y][x - 7 + k]])) { Explore.enter(w, id, { x, y }); w.peaceful = true; Game.go('explore'); return { w, x, y }; }
    }
  }
  throw new Error('no open run');
}

test('ui: auto move off, a direction is one step', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { w, x } = start();
  Game.ui.auto = false;
  A.press(Game, 1);
  wait(t, 2000);
  assert.equal(w.explore.x, x + 1);
});

test('ui: auto move on, a direction walks on until turned off', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { w, x } = start();
  Game.ui.auto = false;
  A.toggleAuto(Game);
  assert.equal(Game.ui.auto, true);
  A.press(Game, 1);
  wait(t, 1000);
  const walked = w.explore.x - x;
  assert.ok(walked >= 3, `walked ${walked}`);
  A.toggleAuto(Game);
  const at = w.explore.x;
  wait(t, 2000);
  assert.equal(w.explore.x, at, 'stopped when turned off');
  assert.equal(Game.ui.walk, null);
});

test('ui: auto move, another direction changes the walk', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { w, x } = start();
  Game.ui.auto = true;
  A.press(Game, 1);
  wait(t, 500);
  const east = w.explore.x;
  assert.ok(east > x);
  A.press(Game, 3);
  wait(t, 500);
  assert.ok(w.explore.x < east, 'walking west now');
  Game.ui.auto = false;
  wait(t, 1000);
});
