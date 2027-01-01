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
  Game.world.settings.autoMove = false;
  A.press(Game, 1);
  wait(t, 2000);
  assert.equal(w.explore.x, x + 1);
});

test('ui: auto move on, a direction walks on until turned off', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { w, x } = start();
  Game.world.settings.autoMove = false;
  A.toggleAuto(Game);
  assert.equal(w.settings.autoMove, true);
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
  Game.world.settings.autoMove = true;
  A.press(Game, 1);
  wait(t, 500);
  const east = w.explore.x;
  assert.ok(east > x);
  A.press(Game, 3);
  wait(t, 500);
  assert.ok(w.explore.x < east, 'walking west now');
  Game.world.settings.autoMove = false;
  wait(t, 1000);
});

// Six squares short of an open east edge, the way across clear on both sides.
function nearEdge() {
  Rand.seed(5);
  Game.newGame(World.presetParty());
  const w = Game.world;
  w.peaceful = true;
  const clear = (id, x, y) => { const g = Explore.grid(id), ch = g.rows[y][x], gr = Explore.groundOf(ch); return gr ? gr.walk !== false && !gr.wall : !!Explore.edgeWay(id, x, y); };
  for (const [id, p] of Object.entries(B.Content.world.places)) {
    if (!p.open || !p.world || !p.map) continue;
    const g = Explore.grid(id);
    for (let y = 3; y < g.h - 3; y++) {
      const way = Explore.edgeWay(id, g.w - 1, y);
      if (!way || way.dx !== 1) continue;
      const to = g.legend[g.rows[y][g.w - 1]].to;
      if ([0, 1, 2, 3, 4, 5, 6, 7].every((k) => clear(id, g.w - 1 - k, y) && clear(to, k, y))) { Explore.enter(w, id, { x: g.w - 4, y }); Game.go('explore'); return { w, id, to }; }
    }
  }
  throw new Error('no open edge');
}

test('ui: auto move walks on over the edge into the next place', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { w, to } = nearEdge();
  w.settings.autoMove = true;
  A.press(Game, 1);
  wait(t, 1500);
  assert.equal(w.place, to);
  assert.ok(w.explore.x >= 2, `walked on to ${w.explore.x}`);
  assert.ok(Game.ui.walk, 'still walking');
  A.toggleAuto(Game);
  assert.equal(Game.ui.walk, null);
  Game.save();   // the crossing's save, before its timer outlives this test's clock
});

test('ui: auto move walks on over the edge from a corner square (the user, 2027-01-01: Isdi, 63,0, north)', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  Rand.seed(5);
  Game.newGame(World.presetParty());
  const w = Game.world;
  w.peaceful = true;
  Explore.enter(w, 'bz_8_8', { x: 63, y: 4 }); Game.go('explore');
  w.settings.autoMove = true;
  A.press(Game, 0);
  wait(t, 1500);
  assert.equal(w.place, 'bz_7_8');
  assert.equal(w.explore.x, 63);
  assert.ok(w.explore.y <= 62, `walked on to ${w.explore.y}`);
  assert.ok(Game.ui.walk, 'still walking');
  A.toggleAuto(Game);
  Game.save();
});

test('ui: a held key steps at the walking pace, and a quick second press waits for the step under way', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { w, x } = start();
  A.press(Game, 1);
  for (let i = 0; i < 33; i++) { t.mock.timers.tick(30); A.press(Game, 1, true); }
  const held = w.explore.x - x;
  assert.ok(held >= 4 && held <= 5, `${held} squares in a second`);
  wait(t, 1000);
  assert.equal(w.explore.x - x, held, 'let go, it stops');
  A.press(Game, 1); A.press(Game, 1);
  assert.equal(w.explore.x - x, held + 1, 'the second waits');
  wait(t, 300);
  assert.equal(w.explore.x - x, held + 2, 'then is taken');
});
