// Voices (docs/world/VOICES.md): a people's stock replies (data/voices.yaml), a person who is only sometimes there (a
// legend npc with `when`), and a place's words on first coming in.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { World, Explore, Content, Parley } = B;

const W = Content.world;
const world = () => World.create(World.presetParty(), { log: false });
const at = (w, hour) => { w.minutes = Math.floor(w.minutes / 1440) * 1440 + hour * 60; };
const squareOf = (pid, npc) => {
  const p = W.places[pid], ch = Object.keys(p.legend).find((k) => p.legend[k].npc === npc), y = p.map.findIndex((r) => r.includes(ch));
  return { x: [...p.map[y]].indexOf(ch), y };
};
// What an npc says to a party it is done with for the day.
const refusal = (id) => {
  const w = world();
  Parley.persistent(w, id).refuseUntil = w.day + 1;
  Parley.start(w, id);
  return w.parley.lines[0].text;
};

test('voices: common answers every key; the peoples answer in their own words', () => {
  for (const k of ['warm', 'cold', 'moved', 'maybe', 'unmoved', 'blank', 'afraid', 'defiant', 'believes', 'catches', 'bought', 'enough', 'insulted', 'refused', 'unwelcome', 'locked']) assert.ok((W.voices.common[k] || []).length, k);
  assert.ok(W.voices.sarnak.refused.includes(refusal('raider_sergeant')));
  assert.ok(W.voices.karvar.refused.includes(refusal('marta_quill')));
  assert.ok(W.voices.common.refused.includes(refusal('pavur')), 'no voice of its own: the common one');
});

test('voices: every generated townsperson has one', () => {
  for (const [id, n] of Object.entries(W.npcs)) if (n.placeholder) { assert.ok(W.voices[n.voice], id); assert.ok(!/placeholder/i.test(n.look), id); }
});

test('Venril stands in the Green Hall only at night, and only for a party that has read the Archive', () => {
  const w = world(), { x, y } = squareOf('sg_hall', 'venril_npc');
  Explore.enter(w, 'sg_hall', 'U');
  const there = () => Explore.peek(w, x, y).kind === 'npc';
  at(w, 12); assert.ok(!there(), 'noon');
  at(w, 23); assert.ok(!there(), 'night, the Archive unread');
  w.flags.sg_archive_read = true;
  assert.ok(there(), 'night, the Archive read');
  at(w, 12); assert.ok(!there(), 'noon again');
  assert.equal(Explore.peek(w, x, y).solid, false, 'and his square is floor');
});

test("a place's words are said once, on first coming in", () => {
  const w = world(), said = () => w.log.filter((l) => l.text.includes(W.places.mill_cellars.blurb)).length;
  Explore.enter(w, 'mill_cellars', '<'); assert.equal(said(), 1);
  Explore.enter(w, 'mill_cellars', '<'); assert.equal(said(), 1);
});
