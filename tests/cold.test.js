// Cold (rules.yaml game.cold; World 5.2): a cold place or ground wears the party faster; warm gear and padding keep it
// off, metal lets it in. Weariness only: never a wound.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { World, Explore, Character: C, Equip } = B;

const bare = (c) => { c.armor = null; c.pieces = []; c.trinkets = []; c.weary = 0; c.wearyCarry = 0; c.wounds = []; };

test('cold: the ice places are cold, home is not; snow ground is', () => {
  const w = World.create(World.presetParty(), { log: false });
  Explore.enter(w, 'ice_warrens', 'U');
  assert.equal(Explore.coldHere(w), 2);
  Explore.enter(w, 'karvar_shrines', '<');
  assert.equal(Explore.coldHere(w), 0);
  assert.equal(B.CONFIG.game.ground['❄'].cold, 1);
});

test('cold: what gets through is the cold less warm gear and padding, plus metal', () => {
  const w = World.create(World.presetParty(), { log: false });
  const c = World.party(w)[0];
  bare(c);
  assert.equal(C.coldLeft(c, 2), 2);
  World.addGood(w, 'fur_cloak', 1); World.addGood(w, 'fur_mittens', 1);
  assert.ok(Equip.equipTrinket(w, c, 'fur_cloak').ok);
  assert.ok(Equip.equipTrinket(w, c, 'fur_mittens').ok);
  assert.equal(C.coldLeft(c, 2), 0);
  c.armor = B.Items.makeArmor('plate');
  assert.equal(C.coldLeft(c, 2), 1, 'plate lets a point in');
  c.armor = B.Items.makeArmor('padded');
  assert.equal(C.coldLeft(c, 3), 0, 'padding keeps one off');
  assert.equal(C.coldLeft(c, 0), 0);
});

test('cold: three hours in the warrens wear a bare hero past a quarter; at home, not; no wounds', () => {
  const run = (place, at) => {
    const w = World.create(World.presetParty(), { log: false });
    const c = World.party(w)[0];
    bare(c);
    Explore.enter(w, place, at);
    World.advance(w, 180);
    return { weary: c.weary / C.freshStamina(c), wounds: c.wounds.length };
  };
  const cold = run('ice_warrens', 'U'), warm = run('karvar_shrines', '<');
  assert.ok(cold.weary >= 0.25, `cold ${cold.weary}`);
  assert.ok(warm.weary < 0.15, `home ${warm.weary}`);
  assert.equal(cold.wounds, 0);
});
