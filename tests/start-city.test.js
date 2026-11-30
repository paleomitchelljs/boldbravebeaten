// New Game's start city (start.yaml starts): the party begins on the chosen town's square on the overworld; that
// town is home (world.home): where the left-for-dead wake and the fallen rise again.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { World, Explore, Town, Content } = B;

const places = Content.world.places;
const S = () => Content.world.start;

test('start city: three starts, Isdi the default, each a town that stands on the overworld', () => {
  assert.deepEqual(S().starts.map((s) => s.id), ['isdi', 'zhomelonga', 'iitanii']);
  assert.deepEqual(S().starts.map((s) => s.town), ['barjiy_city', 'zhomelonga_city', 'burbuma_city']);
  assert.equal(World.startOf().id, 'isdi');
  assert.equal(World.startOf('nonsense').id, 'isdi');
  assert.deepEqual(Content.validate(), []);
});

for (const s of ['isdi', 'zhomelonga', 'iitanii']) {
  test(`start city: a new game in ${s} lands on that town's square and calls it home`, () => {
    const w = World.create(World.presetParty(), { log: false, start: s });
    const town = World.startOf(s).town, at = places[town].at;
    assert.equal(w.home, town);
    assert.equal(World.homeOf(w), town);
    const go = World.startGo(s);
    assert.deepEqual(go, { to: at.place, arrive: { x: at.x, y: at.y } });
    Explore.enter(w, go.to, go.arrive);
    assert.equal(w.place, at.place);
    assert.deepEqual([w.explore.x, w.explore.y], [at.x, at.y]);
  });

  test(`start city: left for dead wakes at home (${s}); the fallen rise again there`, () => {
    const w = World.create(World.presetParty(), { log: false, start: s });
    const at = places[World.startOf(s).town].at;
    Explore.enter(w, 'ember_hall', 'L');
    const r = Town.leftForDead(w);
    assert.ok(r.ok);
    assert.equal(w.place, at.place);
    assert.deepEqual([w.explore.x, w.explore.y], [at.x, at.y]);
    assert.deepEqual(World.homeGo(w), World.startGo(s));
  });
}

test('start city: a world with no home (an old save) falls back to the default start', () => {
  const w = World.create(World.presetParty(), { log: false, start: 'iitanii' });
  delete w.home;
  assert.equal(World.homeOf(w), 'barjiy_city');
});

test('start city: validation names a bad start', () => {
  const was = S().starts, start = S().start;
  try {
    S().starts = was.concat([
      { id: 'nowhere', name: 'N', town: 'no_such_town' },
      { id: 'notown', name: 'M', town: 'stonebridge', go: { to: 'no_such_place' } },
      { id: 'isdi', name: 'Dup', town: 'barjiy_city' },
    ]);
    S().start = 'ghost';
    const msgs = Content.validate().join('\n');
    assert.match(msgs, /start\.starts\.nowhere: town "no_such_town"/);
    assert.match(msgs, /start\.starts\.notown: go to unknown place "no_such_place"/);
    assert.match(msgs, /id missing or repeated/);
    assert.match(msgs, /start "ghost" is not one of starts/);
    S().starts = [];
    assert.match(Content.validate().join('\n'), /starts needs at least one/);
  } finally { S().starts = was; S().start = start; }
});
