// Reagents (the user, 2026-12-12): each reagent's hidden trait does the same thing in every spell it goes into.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load');
const { World, Town, Rand, Magic, Items, Content } = B;

const fresh = () => { Rand.seed(4); return World.create(World.presetParty(), { log: false }); };

test('reagents: every trait a good names is defined; traits change the prep the same way in any spell', () => {
  const { goods, components } = Content.world.items;
  for (const [id, g] of Object.entries(goods)) if (g.component) for (const t of [].concat(g.component.traits || [], g.component.trait || [])) assert.ok(components.traits[t], `${id}: trait ${t}`);
  // Several traits only on a rare reagent (the user, 2026-12-12).
  for (const [id, g] of Object.entries(goods)) if (g.component && [].concat(g.component.traits || []).length > 1) assert.ok(g.component.grade >= 2 && ['rare', 'very rare', 'uncommon'].includes(g.rarity), `${id}: several traits on a common reagent`);
  assert.deepEqual(Items.traitsOf('dragon_blood').map((t) => t.id), ['ember', 'potent', 'wild']);
  const db = Magic.reagentTraits(['dragon_blood', 'wood_twig']);
  assert.equal(db.afflicts.length, 1, 'ember once, though twice in the prep');
  assert.equal(db.mag, Items.traitsOf('dragon_blood').reduce((n, t) => n + (t.mag || 0), 0));
  const w = fresh();
  const a = World.party(w)[0];
  a.skills.arcane = 3; a.spells = ['fire_bolt', 'frost_bolt', 'stone_shot']; a.preps = {};
  for (const g of ['salt', 'paper', 'stone_chips', 'clay', 'wood_twig']) World.addGood(w, g, 5);
  World.addGood(w, 'goblin_blood', 0);
  // Frost bolt (salt, paper): salt steadies. Stone shot (stone, clay): clay lasts. Plain chips and paper: nothing.
  assert.ok(Town.prep(w, a, 'frost_bolt', ['salt', 'paper'], 1).ok);
  assert.ok(Town.prep(w, a, 'stone_shot', ['stone_chips', 'clay'], 1).ok);
  const opts = Magic.castableOptions(a);
  const frost = opts.find((o) => o.spell.id === 'frost_bolt'), stone = opts.find((o) => o.spell.id === 'stone_shot');
  assert.equal(frost.spell.backlash, Items.traitOf('salt').backlash, 'salt eases the backlash');
  assert.match(frost.label, /\(salt\)/, 'named for its reagent');
  assert.equal(stone.spell.backlash, 0);
  // The same trait in two spells: an ember reagent sets whatever the bolt hits alight, fire or frost.
  World.addGood(w, 'goblin_blood', 4);
  a.spells.push('heal');
  const plan1 = Magic.prepPlan(a, 'fire_bolt', { wood_twig: 1, salt: 1 }, ['wood_twig', 'salt']);
  assert.deepEqual(plan1.with, ['salt', 'wood_twig']);
  const t1 = Magic.reagentTraits(plan1.with), t2 = Magic.reagentTraits(['wood_twig', 'paper']);
  assert.deepEqual(t1.afflicts, t2.afflicts, 'ash twig burns in any spell');
  assert.equal(t1.afflicts[0].cond, 'burning');
  // Traits count once: two salts steady no more than one.
  assert.equal(Magic.reagentTraits(['salt', 'salt']).backlash, Items.traitOf('salt').backlash);
});
