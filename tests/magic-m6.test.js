// Magic overhaul M6 (docs/magic/OVERHAUL.md): general preps (potion, scroll, talisman) and Charge Item.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load');
const { Character: C, World, Town, Rand, Magic } = B;

const fresh = () => { Rand.seed(3); return World.create(World.presetParty(), { log: false }); };
const stockUp = (w, n) => { for (const g of ['clay', 'paper', 'stone_chips', 'salt', 'beast_blood', 'wood_twig', 'bone_shard', 'hair_lock', 'shed_scales', 'herbs', 'ink']) World.addGood(w, g, n || 20); };

test('M6: a potion costs twice, needs its feat and a fitting shape, and anyone carries it', () => {
  const w = fresh(); stockUp(w);
  const [a, b] = World.party(w);
  a.skills.arcane = 3; a.spells = ['heal', 'fire_bolt']; a.preps = {};
  assert.ok(Magic.cannotForm(a, 'heal', 'potion'), 'needs Brew Potions');
  a.feats.brew_potions = 1;
  assert.equal(Magic.cannotForm(a, 'heal', 'potion'), null);
  assert.ok(Magic.cannotForm(a, 'fire_bolt', 'potion'), 'a bolt is no potion');
  assert.equal(Magic.prepMinutes(a, 'heal', 'potion'), 2 * Magic.prepMinutes(a, 'heal'));
  assert.equal(Magic.unitsOf('heal', 'potion').length, 2 * Magic.unitsOf('heal').length);
  const r = Town.prep(w, a, 'heal', null, 1, 'potion');
  assert.ok(r.ok, r.reason);
  const pk = Magic.prepsOf(a).find((p) => p.form === 'potion' && p.id === 'heal').key;
  assert.equal(Magic.prepCount(a, pk), 1);
  assert.equal(Town.givePrep(w, a, b, 'heal').ok, false, 'a personal prep stays');
  assert.ok(Town.givePrep(w, a, b, pk).ok);
  b.spells = [];
  const o = Magic.spellOptions(b).find((x) => x.form === 'potion');
  assert.ok(o, 'a non-caster can drink it');
  assert.equal(o.maxRange, 0, 'on themself');
  assert.match(o.label, /Potion of Heal/);
});

test('M6: a scroll reads any spell with no backlash; a talisman needs no free hand', () => {
  const w = fresh(); stockUp(w);
  const [a] = World.party(w);
  a.skills.arcane = 3; a.spells = ['fire_bolt', 'shield']; a.preps = {};
  a.feats.scribe_scrolls = 1; a.feats.make_talismans = 1;
  assert.ok(Town.prep(w, a, 'fire_bolt', null, 1, 'scroll').ok);
  assert.ok(Town.prep(w, a, 'shield', null, 1, 'talisman').ok);
  const opts = Magic.spellOptions(a);
  assert.ok(opts.find((x) => x.form === 'scroll' && x.kind === 'strike'), 'a fire bolt scroll is a bolt');
  const t = opts.find((x) => x.form === 'talisman');
  assert.ok(t && t.held);
});

test('M6: Charge Item puts charges in a weapon; a bolt fires on a hit; any other spell is an item power', () => {
  const w = fresh(); stockUp(w);
  const [a] = World.party(w);
  a.skills.arcane = 4; a.spells = ['fire_bolt', 'haste']; a.preps = {};
  const blade = C.wieldedWeapon(a);
  assert.equal(Town.chargeItem(w, a, blade, 'fire_bolt').ok, false, 'needs the feat');
  a.feats.charge_item = 1;
  const r = Town.chargeItem(w, a, blade, 'fire_bolt');
  assert.ok(r.ok, r.reason);
  assert.deepEqual(blade.charged, { spell: 'fire_bolt', n: B.CONFIG.magic.charge.per[1] });
  assert.ok(Magic.chargeOnHit(blade));
  assert.ok(!Magic.powerOptions(a).some((o) => o.power && /charge/.test(o.power.name)), 'an on-hit charge is no item action');
  const armor = a.armor;
  assert.ok(Town.chargeItem(w, a, armor, 'haste').ok);
  const p = Magic.powerOptions(a).find((o) => o.power && /Haste charge/.test(o.power.name));
  assert.ok(p, 'haste in the armor is an item action');
  assert.equal(p.power.left, 3);
  assert.ok(Magic.usePower(a, p));
  assert.equal(armor.charged.n, 2);
  Magic.rechargeAll(a);
  assert.equal(armor.charged.n, 2, 'charges do not come back with rest');
});

test('M6: a charged blade fires its Kindle into what it hits, a charge gone', async () => {
  const Clock = require('./clock');
  const { Combat, Items } = B;
  const roll = (fill) => async (req) => Array.from({ length: req.count }, () => fill);
  const a = C.newCharacter({ name: 'A', side: 'party', starterGear: false });
  a.base.INT = 8; a.skills.arcane = 4; // the wielder's own numbers set the contest
  const sw = Items.makeWeapon('longsword'); a.weapons.push(sw); a.wield = sw.id; a.stamina = C.maxStamina(a);
  const t = C.newCharacter({ name: 'T', side: 'enemy', starterGear: false }); t.armor = Items.makeArmor('plate', 'full', 'average'); t.stamina = C.maxStamina(t);
  sw.charged = { spell: 'kindle', n: 2 };
  const chars = { [a.id]: a, [t.id]: t };
  const enc = Combat.createEncounter('t', [a.id, t.id], chars, 8, 5);
  enc.pos[a.id] = { x: 1, y: 2 }; enc.pos[t.id] = { x: 2, y: 2 };
  await Clock.start(enc, chars, roll(5));
  const swing = C.attackOptions(a).find((o) => o.motion === 'swing');
  await Clock.act(enc, chars, { actor: a.id, type: 'strike', option: swing, target: t.id }, { roller: roll(3), react: () => null });
  assert.equal(sw.charged.n, 1, 'a charge spent');
  assert.ok(B.Conditions.get(t, 'burning'), 'kindled');
});
