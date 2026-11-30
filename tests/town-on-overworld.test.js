// A town record reached from the overworld (World 3.4): `enter {location, town}` doors, `npc` citizens in the streets,
// and a record's `at` as where it stands (start, respawn, travel land there).
const test = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./fakedom.js');
fake.install();
const B = require('./legacy.js');
for (const f of ['ui/dom', 'ui/dice', 'ui/views/roster', 'ui/views/battle', 'ui/game/art', 'ui/game/icons', 'ui/game/sprites', 'ui/game/tilemap', 'ui/game/mapview', 'ui/game/bits', 'ui/game/feattree', 'ui/game/game', 'ui/game/overlays', 'ui/game/charsheet',
  'ui/game/screens/title', 'ui/game/screens/create', 'ui/game/screens/town', 'ui/game/screens/explore', 'ui/game/screens/parley', 'ui/game/screens/battle']) require('../src/' + f + '.js');
const { UI, World, Explore, Town, Content } = B;
const Game = UI.Game;
const places = Content.world.places;

const field = {
  name: 'Fixture field', kind: 'field', blurb: '.', world: [9, 9],
  map: ['.......', '.......', '.......', '.......', '.......'],
  legend: {
    D: { kind: 'enter', location: 'hall', town: 'fixture_town' },
    B: { kind: 'enter', location: 'nowhere', town: 'fixture_town' },
    C: { kind: 'npc', npc: 'marta_quill' },
  },
};
field.map = ['<......', '..D.C..', '.......', '.......', '.......'];
const town = {
  name: 'Fixture town', kind: 'town', blurb: '.', at: { place: 'fixture_field', x: 2, y: 3 },
  locations: [{ id: 'hall', name: 'The Hall', blurb: '.', npcs: ['marta_quill'], services: [] }],
};

function withFixture(fn) {
  places.fixture_field = field; places.fixture_town = town;
  const start = Content.world.start;
  try { return fn(); } finally { delete places.fixture_field; delete places.fixture_town; Content.world.start = start; }
}

test('town on overworld: validation names bad doors and bad at', () => {
  withFixture(() => {
    const bad = B.Content.validate().filter((m) => /fixture/.test(m));
    assert.ok(bad.some((m) => /legend\.B.*nowhere/.test(m)), bad.join('\n'));
    assert.ok(!bad.some((m) => /legend\.(D|C)\b/.test(m)), bad.join('\n'));
    assert.ok(!bad.some((m) => /fixture_town\.at/.test(m)));
    town.at = { place: 'nope', x: 1, y: 1 };
    assert.ok(B.Content.validate().some((m) => /fixture_town\.at/.test(m)));
    town.at = { place: 'fixture_field', x: 2, y: 3 };
  });
});

test('town on overworld: an enter door with a town opens its location; leaving returns to the square', () => {
  withFixture(() => {
    delete field.legend.B; field.map[0] = '<......';
    const w = World.create(World.presetParty(), { log: false });
    Game.world = w;
    Explore.enter(w, 'fixture_field', '<');
    // Step onto the door: the event carries the town id.
    w.explore.x = 1; w.explore.y = 1; w.explore.dir = 1;
    const ev = Explore.move(w, 0);
    const e = (ev.events || ev).find((q) => q.type === 'enter');
    assert.ok(e, 'a step onto the door raises enter');
    assert.equal(e.def.town, 'fixture_town');
    Game.error = null;
    Game.enterLocation(e.def.location, e.def.town);
    assert.equal(Game.error, null, Game.error && Game.error.stack);
    assert.equal(Game.screen, 'town');
    assert.equal(Game.ui.town, 'fixture_town');
    assert.match(app().textContent, /The Hall/);
    assert.match(app().textContent, /Marta/);
    assert.equal(w.place, 'fixture_field', 'the party stays on the overworld');
    const back = [...fake.doc.querySelectorAll('button')].find((b) => /Back to the street/.test(b.textContent));
    back.click();
    assert.equal(Game.screen, 'explore');
    assert.equal(w.place, 'fixture_field');
    assert.deepEqual([w.explore.x, w.explore.y], [2, 1]);
  });
});

test('town on overworld: an npc legend entry is a citizen in the streets', () => {
  withFixture(() => {
    const w = World.create(World.presetParty(), { log: false });
    Explore.enter(w, 'fixture_field', '<');
    const c = Explore.peek(w, 4, 1);
    assert.equal(c.kind, 'npc');
    assert.equal(c.def.npc, 'marta_quill');
  });
});

test('town on overworld: a town with `at` is entered, left and woken in on that square', () => {
  withFixture(() => {
    const w = World.create(World.presetParty(), { log: false });
    assert.deepEqual(Explore.townStand('fixture_town'), town.at);
    Explore.enter(w, 'fixture_town', '<');
    assert.equal(w.place, 'fixture_field');
    assert.deepEqual([w.explore.x, w.explore.y], [2, 3]);
    // Left for dead: wakes at the start place.
    Content.world.start = Object.assign({}, Content.world.start, { place: 'fixture_town' });
    w.place = 'ember_hall'; w.explore = null;
    const r = Town.leftForDead(w);
    assert.ok(r.ok);
    assert.equal(w.place, 'fixture_field');
    assert.deepEqual([w.explore.x, w.explore.y], [2, 3]);
    // A new game that starts in the town (a go to it) lands there too.
    Game.world = w;
    Game.travel({ to: 'fixture_town' });
    assert.equal(Game.screen, 'explore');
    assert.equal(w.place, 'fixture_field');
    // The old behaviour: a town without `at` is still its menu.
    const menu = Object.entries(places).find(([, p]) => p.kind === 'town' && !p.at && !p.map);
    if (menu) { Explore.leave(w, menu[0]); assert.equal(w.place, menu[0]); assert.equal(w.explore, null); }
  });
});

function app() { return fake.doc.getElementById('app'); }
