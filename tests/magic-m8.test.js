// Magic overhaul M8 (docs/magic/OVERHAUL.md): Bind Item.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load');
const { Character: C, World, Town, Rand, Magic, Combat, Conditions } = B;

const goods = B.Content.world.items.goods;
const gemOf = (g) => Object.keys(goods).find((x) => goods[x].component && goods[x].component.kind === 'gem' && goods[x].component.grade === g);

test('M8: Bind Item costs ten preps and a gem; a bound ward is on all fight; a bound bolt is a power once a rest', async () => {
  Rand.seed(4);
  const w = World.create(World.presetParty(), { log: false });
  for (const g of ['paper', 'stone_chips', 'wood_twig', 'salt']) World.addGood(w, g, 40);
  const [a] = World.party(w);
  a.skills.arcane = 6; a.spells = ['shield', 'fire_bolt'];
  assert.equal(Town.bindItem(w, a, a.armor, 'shield').ok, false, 'needs the feat');
  a.feats.bind_item = 1;
  assert.match(Town.bindItem(w, a, a.armor, 'shield').reason, /gem/, 'needs a gem');
  World.addGood(w, gemOf(1), 2);
  const before = World.goodCount(w, 'paper');
  const r = Town.bindItem(w, a, a.armor, 'shield');
  assert.ok(r.ok, r.reason);
  assert.equal(before - World.goodCount(w, 'paper'), B.CONFIG.magic.bind.cost, 'ten preps of paper');
  assert.ok(Magic.boundConstant(a.armor));
  const blade = C.wieldedWeapon(a);
  assert.ok(Town.bindItem(w, a, blade, 'fire_bolt').ok);
  const p = Magic.powerOptions(a).find((o) => o.power && /\(bound\)/.test(o.power.name));
  assert.ok(p && p.power.left === 1);
  assert.ok(Magic.usePower(a, p));
  assert.equal(Magic.powerOptions(a).find((o) => o.power && /\(bound\)/.test(o.power.name)).power.left, 0);
  Magic.rechargeAll(a);
  assert.equal(Magic.powerOptions(a).find((o) => o.power && /\(bound\)/.test(o.power.name)).power.left, 1, 'back after a rest');
  // As a fight starts the bound shield is on them.
  const t = C.newCharacter({ name: 'T', side: 'enemy', starterGear: false });
  const chars = { [a.id]: a, [t.id]: t };
  const enc = Combat.createEncounter('t', [a.id, t.id], chars, 8, 5);
  enc.pos[a.id] = { x: 1, y: 2 }; enc.pos[t.id] = { x: 5, y: 2 };
  Magic.applyBound(enc, chars);
  assert.ok(Conditions.get(a, 'warded'));
});
