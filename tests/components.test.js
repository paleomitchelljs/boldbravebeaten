// Spell components (docs/magic/OVERHAUL.md M1): kinds, grades, stand-ins, sources.
const test = require('node:test');
const assert = require('node:assert');
const B = require('./load');

const goods = B.Content.world.items.goods;
const comps = Object.entries(goods).filter(([, g]) => g.component);

test('the user\'s common kinds each have a grade-1 good', () => {
  for (const k of ['clay', 'paper', 'stone', 'salt', 'blood', 'wood', 'bone', 'hair', 'scale'])
    assert.ok(comps.some(([, g]) => g.component.kind === k && g.component.grade === 1), k);
});

test('moderate, gem and potent goods the user named exist at their grades', () => {
  const at = (id, kind, grade) => assert.deepStrictEqual([goods[id].component.kind, goods[id].component.grade], [kind, grade], id);
  at('spider_venom', 'venom', 2); at('troll_blood', 'blood', 2); at('obsidian', 'stone', 2);
  at('dragon_blood', 'blood', 3); at('dragon_scale', 'scale', 3); at('griffon_feather', 'feather', 3); at('golem_clay', 'clay', 3);
  for (const g of [1, 2, 3]) assert.ok(comps.some(([, c]) => c.component.kind === 'gem' && c.component.grade === g), 'gem ' + g);
});

test('a finer good stands in for a lesser one and boosts it; a lesser one never serves', () => {
  assert.strictEqual(B.Items.componentServes('beast_blood', 'blood', 1), 0);
  assert.strictEqual(B.Items.componentServes('dragon_blood', 'blood', 1), 2);
  assert.strictEqual(B.Items.componentServes('troll_blood', 'blood', 3), null);
  assert.strictEqual(B.Items.componentServes('ruby', 'blood', 1), null);
});

test('every moderate and potent part drops from some monster', () => {
  const fs = require('fs');
  const mons = B.Yaml.parse(fs.readFileSync(require('path').join(__dirname, '..', 'data', 'monsters.yaml'), 'utf8'));
  const dropped = new Set(Object.values(mons).flatMap((m) => Object.keys((m && m.parts) || {})));
  for (const [id, g] of comps) if (g.kind === 'part' && g.component.grade >= 2) assert.ok(dropped.has(id), id);
});

test('the common pouch rolls components', () => {
  let n = 0;
  for (let i = 0; i < 50; i++) n += B.Loot.roll('pouch_common').goods.filter((x) => goods[x.id].component).length;
  assert.ok(n >= 45, String(n));
});
