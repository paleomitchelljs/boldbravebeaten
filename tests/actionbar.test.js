// The action bar (docs/melee/ACTION-BAR.md): defaults from the kit, presets, setting a slot, every palette ref a symbol.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { World, ActionBar: AB, Content } = B;

test('action bar: every hero\'s default holds the lists and Move, a caster\'s Cast and spells, ten slots', () => {
  const w = World.create(World.presetParty(), { log: false });
  for (const c of World.party(w)) {
    const bar = AB.defaultBar(c);
    assert.equal(bar.length, AB.SLOTS);
    for (const r of AB.ESSENTIAL) assert.ok(bar.includes(r), `${c.name}: ${r}`);
    if ((c.spells || []).length) { assert.ok(bar.includes('group:cast'), c.name); assert.ok(bar.some((r) => /^spell:/.test(r || '')), c.name); }
    const main = (c.weapons || []).find((x) => x.id === c.wield);
    if (main) for (const m of B.DATA.WEAPONS[main.type].motions || []) assert.ok(bar.includes('motion:' + (m === 'twoHanded' ? 'swing' : m)), `${c.name}: ${m}`);
  }
});

test('action bar: presets, set and clear; the hero keeps their own', () => {
  const w = World.create(World.presetParty(), { log: false });
  const c = World.party(w)[0];
  assert.deepEqual(AB.preset(c, 'classic').slice(0, 8), AB.CLASSIC);
  AB.set(c, 2, 'action:rally');
  assert.equal(AB.barOf(c)[2], 'action:rally');
  AB.set(c, 2, null);
  assert.equal(AB.barOf(c)[2], null);
  AB.usePreset(c, 'empty');
  assert.ok(AB.barOf(c).every((r) => r === null));
});

test('action bar: every ref the palette offers has a symbol (data/icons.yaml), every spell element a glyph', () => {
  const icons = Content.world.icons;
  const w = World.create(World.presetParty(), { log: false });
  for (const c of World.party(w)) {
    for (const list of Object.values(AB.palette(c, { salve: 1 }))) for (const ref of list) {
      if (/^spell:/.test(ref) || /^item:/.test(ref)) continue;
      assert.ok(icons.actions[ref], `${ref} has no symbol`);
    }
  }
  for (const el of new Set(require('fs').readFileSync(require('path').join(__dirname, '../data/spells.yaml'), 'utf8').match(/elem: [a-z]+/g).map((x) => x.slice(6)))) assert.ok(icons.elements[el], `element ${el}`);
  for (const s of Object.keys(B.CONFIG.magic.book.schools)) assert.ok(icons.schools[s], `school ${s}`);
});

test('action bar: every spell has a form colour (by its shape) and an element glyph; spells of a kind may share one', () => {
  const icons = Content.world.icons;
  const ids = require('fs').readFileSync(require('path').join(__dirname, '../data/spells.yaml'), 'utf8').match(/^  (\w+): \{name/gm).map((l) => l.trim().split(':')[0]);
  let n = 0;
  for (const id of ids) {
    const s = B.Magic.spellDef(id);
    if (!s || !s.school) continue;
    n++;
    if (s.shape) assert.ok(icons.shapes[s.shape], `${id}: shape ${s.shape} has no form`);
    const form = icons.shapes[s.shape] || 'utility';
    assert.ok(icons.forms[form] && /^#[0-9a-f]{6}$/.test(icons.forms[form].color), `${id}: form ${form}`);
    assert.ok(icons.elements[s.elem || 'magic'], `${id}: element ${s.elem}`);
  }
  assert.ok(n > 60);
});
