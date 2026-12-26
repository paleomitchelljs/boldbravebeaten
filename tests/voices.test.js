// Voices (docs/world/VOICES.md): a people's stock replies (data/voices.yaml), who stands where (a legend npc, with or
// without `when`), and a place's words on first coming in.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { World, Explore, Content, Parley } = B;

const W = Content.world;
const world = () => World.create(World.presetParty(), { log: false });
const at = (w, hour) => { w.minutes = Math.floor(w.minutes / 1440) * 1440 + hour * 60; };
const squareOf = (pid, npc) => {
  const p = W.places[pid], ch = Object.keys(p.legend).find((k) => p.legend[k].npc === npc), y = p.map.findIndex((r) => r.includes(ch));
  return { x: [...p.map[y]].indexOf(ch), y, ch };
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

test('Venril is always in the Green Hall, whatever the hour', () => {
  const w = world(), { x, y } = squareOf('sg_hall', 'venril_npc');
  Explore.enter(w, 'sg_hall', 'U');
  for (const h of [0, 6, 12, 19, 23]) { at(w, h); assert.equal(Explore.peek(w, x, y).kind, 'npc', `${h}:00`); }
});

test('a legend npc with `when` is there only while it holds; the square is floor otherwise', () => {
  const w = world(), { x, y, ch } = squareOf('sg_hall', 'venril_npc'), def = W.places.sg_hall.legend[ch];
  def.when = { flag: 'test_here' };
  try {
    Explore.enter(w, 'sg_hall', 'U');
    assert.equal(Explore.peek(w, x, y).kind, 'floor');
    assert.equal(Explore.peek(w, x, y).solid, false);
    w.flags.test_here = true;
    assert.equal(Explore.peek(w, x, y).kind, 'npc');
  } finally { delete def.when; }
});

test("Shegambea's pack is always the pack: Ishamar answers at any hour, and asking him quiets the Garrison", () => {
  const pid = Object.keys(W.places).find((id) => (W.places[id].encounters || {}).sg_garrison), e = W.places[pid].encounters.sg_garrison;
  for (const t of W.npcs.ishamar.topics) for (const k of ['night', 'part', 'moon', 'calendar']) assert.equal((t.requires || {})[k], undefined, `${t.id}: ${k}`);
  assert.ok(e.foes.every((f) => f.monster === 'werewolf'));
  for (const h of [0, 12]) {
    const w = world(); at(w, h);
    Parley.start(w, 'ishamar', { type: 'encounter', spec: e });
    assert.equal(w.parley.lines[0].text, W.npcs.ishamar.greeting, `${h}:00`);
    Parley.ask(w, 'clearance');
    assert.ok(e.peaceFlags.some((f) => w.flags[f]), `${h}:00: the Garrison stands down`);
  }
});

test('everyone opens with a short hello, by the time of day, and nothing else', () => {
  const long = Object.entries(W.npcs).filter(([, n]) => (n.greeting || '').replace(/\([^)]*\)/g, '').split(/\s+/).filter(Boolean).length > 12).map(([id]) => id);
  assert.deepEqual(long, [], 'an opening line is twelve words at most: the rest waits to be asked');
  const w = world(), say = (id, h) => { at(w, h); return Parley.start(w, id).lines[0].text; };
  assert.equal(say('captain_hollis', 8), 'Good morning. Malo, Karvar Watch. What do you need?');
  assert.match(say('captain_hollis', 14), /^Good afternoon\./); assert.match(say('captain_hollis', 23), /^Good evening\./);
  for (const id of Object.keys(W.npcs)) assert.doesNotMatch(Parley.start(w, id).lines[0].text, /[{}]/, id);
});

test('nobody of the wilds turns a new party away: beasts keep no ledger', () => {
  for (const [id, n] of Object.entries(W.npcs)) if (n.faction === 'wilds') { const w = world(); assert.equal(Parley.start(w, id).ended, false, id); }
});

test("a place's words are said once, on first coming in", () => {
  const w = world(), said = () => w.log.filter((l) => l.text.includes(W.places.mill_cellars.blurb)).length;
  Explore.enter(w, 'mill_cellars', '<'); assert.equal(said(), 1);
  Explore.enter(w, 'mill_cellars', '<'); assert.equal(said(), 1);
});
