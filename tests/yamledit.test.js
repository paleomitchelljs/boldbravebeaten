// YamlEdit (src/data/yamledit.js): the editors write one entry, leaving the rest of a data file as it was.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
require('../src/data/yaml.js');
require('../src/data/yamledit.js');
const E = globalThis.BBB.YamlEdit;
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'data', f), 'utf8');
const changed = (a, b) => { const x = a.split('\n'), y = b.split('\n'); return x.length === y.length ? x.filter((l, i) => l !== y[i]).length : -1; };

test('yamledit: a map and legend written back unchanged leave the file as it was, rows and all', () => {
  const t = read('outdoors.yaml'), id = Object.keys(globalThis.BBB.Yaml.parse(t))[0];
  const map = E.getPath(t, [id, 'map']), legend = E.getPath(t, [id, 'legend']);
  assert.equal(E.setPath(t, [id, 'map'], map), t);
  assert.equal(E.setFields(t, [id, 'legend'], legend), t);
  const m2 = map.slice(); m2[3] = ',' + m2[3].slice(1);
  assert.equal(changed(t, E.setPath(t, [id, 'map'], m2)), map[3][0] === ',' ? 0 : 1);
});

test('yamledit: a list item found by id; only the changed field is rewritten, comments kept', () => {
  const t = read('start.yaml'), id = E.getPath(t, ['recruits'])[0].id;
  const r = E.getPath(t, ['recruits', { id }]);
  const t2 = E.setFields(t, ['recruits', { id }], Object.assign({}, r, { name: 'Someone Else' }));
  assert.equal(changed(t, t2), 1);
  assert.equal(E.getPath(t2, ['recruits', { id }]).name, 'Someone Else');
  assert.deepEqual(E.getPath(t2, ['presets']), E.getPath(t, ['presets']));
});

test('yamledit: add, delete and nest; a missing parent is refused', () => {
  const t = 'a:\n  b: 1  # kept\n  c: [x, y]\n# between\nd: {e: 2}\n';
  assert.equal(E.setPath(t, ['a', 'c'], ['z']), 'a:\n  b: 1  # kept\n  c: [z]\n# between\nd: {e: 2}\n');
  assert.equal(E.setPath(t, ['a', 'k'], 3), 'a:\n  b: 1  # kept\n  c: [x, y]\n  k: 3\n# between\nd: {e: 2}\n');
  assert.equal(E.setPath(t, ['a', 'c'], undefined), 'a:\n  b: 1  # kept\n# between\nd: {e: 2}\n');
  assert.deepEqual(E.getPath(E.setPath(t, ['f'], { on: 'x', g: [1, 2] }), ['f']), { on: 'x', g: [1, 2] });
  assert.match(E.setPath(t, ['f'], { on: 'x' }), /"on": x/);
  assert.throws(() => E.setPath(t, ['nope', 'x'], 1));
});
