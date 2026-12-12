// Every flag the content reads has a setter (tools/flags.js); and the new setters land.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { execFileSync } = require('child_process');
const G = require('./load.js');

test('flags: no condition reads a flag nothing sets', () => {
  const out = (() => { try { return execFileSync('node', [path.join(__dirname, '..', 'tools', 'flags.js')], { encoding: 'utf8' }); } catch (e) { return e.stdout + 'FAILED'; } })();
  assert.ok(!out.includes('FAILED'), out.split('Set, never read')[0]);
});

test('flags: Lodge standing needs the oath and the caught cell', () => {
  const topic = (id) => G.Content.world.npcs.lodge_warden.topics.find((t) => t.id === id);
  assert.deepEqual(topic('deed').requires.flag, ['slayers_oath', 'ring_cell_caught', 'lodge_told_ribs']);
  assert.ok(topic('deed').sets.includes('ibrati_lodge_standing'));
  assert.ok(G.Content.world.places.ibrati_ribhall.encounters.ringcell.flags.includes('ring_cell_caught'));
});
