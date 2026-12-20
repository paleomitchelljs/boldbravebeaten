// Words in a place (docs/world/NOTES.md): read, look, event, and things to do (act).
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { World, Explore, Rand, Content } = B;

const fresh = () => { Rand.seed(1); return World.create(World.presetParty(), { log: false }); };
function withPlace(place, fn) {
  Content.world.places.t_words = Object.assign({ name: 't_words', kind: 'dungeon', level: 1, encounters: {} }, place);
  try { return fn(); } finally { delete Content.world.places.t_words; }
}
const notes = (r) => r.events.filter((e) => e.type === 'note');

test('words: a look shows once under its label, and sets its flag', () => withPlace({
  map: ['#####', '#<L.#', '#####'],
  legend: { '<': { kind: 'stairs', to: 'karvar', at: null }, L: { kind: 'look', label: 'A pen', text: 'Stakes.', sets: ['pen_seen'] } },
}, () => {
  const w = fresh();
  Explore.enter(w, 't_words', '<');
  const r = Explore.go(w, 1);
  assert.deepEqual(notes(r).map((e) => [e.title, e.text]), [['A pen', 'Stakes.']]);
  assert.ok(World.flag ? World.flag(w, 'pen_seen') : w.flags.pen_seen);
  Explore.go(w, 1); const back = Explore.go(w, 3);
  assert.equal(notes(back).length, 0, 'once');
}));

test('words: an event waits for its hour', () => withPlace({
  map: ['#####', '#<E.#', '#####'],
  legend: { '<': { kind: 'stairs', to: 'karvar', at: null }, E: { kind: 'event', label: 'Singing', text: 'A hymn.', when: { part: 'night' } } },
}, () => {
  const w = fresh();
  Explore.enter(w, 't_words', '<');
  if (B.Cond.test(w, { part: 'night' })) return;   // the start hour is day
  assert.equal(notes(Explore.go(w, 1)).length, 0, 'not by day');
  Explore.go(w, 1);
  while (!B.Cond.test(w, { part: 'night' })) World.advance(w, 30);
  assert.deepEqual(notes(Explore.go(w, 3)).map((e) => e.title), ['Singing'], 'at night');
}));

test('words: writing on a standing thing is solid and read by facing it, again when asked', () => withPlace({
  map: ['#####', '#<.R#', '#####'],
  legend: { '<': { kind: 'stairs', to: 'karvar', at: null }, R: { kind: 'read', label: 'A board', by: 'the garrison', for: 'a notice', sprite: 'signpost', text: 'EARS PAID.', sets: ['board_read'] } },
}, () => {
  const w = fresh();
  Explore.enter(w, 't_words', '<');
  Explore.go(w, 1);
  const bump = Explore.go(w, 1);
  assert.equal(bump.moved, false);
  assert.ok(bump.events.some((e) => e.type === 'prompt'));
  const f = Explore.facing(w);
  assert.deepEqual(f.actions.map((a) => a.id), ['read']);
  for (let i = 0; i < 2; i++) {
    const r = Explore.act(w, 'read');
    assert.deepEqual(notes(r).map((e) => [e.title, e.text]), [['You read', 'EARS PAID.']]);
  }
}));

test('words: a loose scroll is read by stepping on it', () => withPlace({
  map: ['#####', '#<S.#', '#####'],
  legend: { '<': { kind: 'stairs', to: 'karvar', at: null }, S: { kind: 'read', label: 'Letters', by: 'a soldier', for: 'home', sprite: 'scroll', text: 'Dear mother.' } },
}, () => {
  const w = fresh();
  Explore.enter(w, 't_words', '<');
  const r = Explore.go(w, 1);
  assert.equal(r.moved, true);
  assert.deepEqual(notes(r).map((e) => e.title), ['You read']);
}));

test('words: a thing to do waits for the choice, then is done once', () => withPlace({
  map: ['#####', '#<.X#', '#####'],
  legend: { '<': { kind: 'stairs', to: 'karvar', at: null }, X: { kind: 'act', label: 'The dam', sprite: 'log', act: 'Pull the timbers loose', see: 'Timbers.', after: 'Gone.', text: 'The flood pours east.', sets: ['banks_restored'] } },
}, () => {
  const w = fresh();
  Explore.enter(w, 't_words', '<');
  Explore.go(w, 1);
  const bump = Explore.go(w, 1);
  assert.equal(bump.moved, false);
  assert.equal(notes(bump).length, 0, 'walking into it does nothing by itself');
  assert.ok(!w.flags.banks_restored);
  let f = Explore.facing(w);
  assert.equal(f.text, 'Timbers.');
  assert.deepEqual(f.actions.map((a) => a.label), ['Pull the timbers loose']);
  const r = Explore.act(w, 'act');
  assert.deepEqual(notes(r).map((e) => [e.title, e.text]), [['The dam', 'The flood pours east.']]);
  assert.ok(w.flags.banks_restored);
  f = Explore.facing(w);
  assert.equal(f.actions.length, 0);
  assert.equal(f.text, 'Gone.');
}));

test('words: no note kind is left in the data, and every read names who made it and why', () => {
  for (const [id, p] of Object.entries(Content.world.places)) for (const [k, d] of Object.entries(p.legend || {})) {
    assert.notEqual(d.kind, 'note', `${id}.${k}`);
    if (d.kind === 'read') assert.ok(d.by && d.for && d.sprite, `${id}.${k}`);
  }
});
