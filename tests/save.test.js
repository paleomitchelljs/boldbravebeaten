// Save versions (src/game/save.js): old shapes are upgraded step by step on load; supplies are in one place at a time.
const test = require('node:test');
const assert = require('node:assert');
const B = require('./load.js');
const { World, Save, Rand } = B;

const fresh = () => { Rand.seed(3); return World.create(World.presetParty(), { log: false }); };

test('save: a new world is at the current version; a save from a newer one is refused', () => {
  const w = fresh();
  assert.equal(w.version, Save.VERSION);
  const text = Save.serialize(Object.assign({}, w, { version: Save.VERSION + 1 }));
  assert.throws(() => Save.deserialize(text), /newer version/);
});

test('save: a version-2 save comes up to the current shape', () => {
  const w = fresh();
  const c = World.party(w)[0];
  c.trinkets = [{ name: 'Sash', slot: 'charm', effects: { apMult: 0.8 } }];
  c.status.grappledBy = ['x']; c.status.pinned = true; delete c.status.grapple;
  c.gold = 5;
  w.pack.gear.push({ id: 'old1', kind: 'weapon', type: 'longsword', quality: 'masterwork', enchant: { drain: { stamina: 0.5 } } });
  w.battle = { foes: { t1: Object.assign(B.Enemies.makeMonster('caveTroll')[0], { id: 't1' }) } };
  w.battle.foes.t1.traits = { regen: { con: 1, stamina: 6 }, nimble: 1, magicImmune: true };
  // Attribute damage and bleeding from before step E.
  delete c.wounds;
  c.damage = { STR: 2, DEX: 3, CON: 1, SPD: 0, INT: 0, WIL: 0, WIS: 0, CHA: 0 };
  c.bleeds = [{ remaining: 4, beats: 2 }];
  w.supplies.bandages = 4;
  w.version = 2;
  const back = Save.deserialize(Save.serialize(w));
  const d = World.party(back)[0];
  assert.equal(back.version, Save.VERSION);
  assert.deepEqual(d.trinkets[0].effects, { costMult: 0.8 });
  assert.equal(d.trinkets[0].slot, 'neck');
  assert.deepEqual(d.status.grapple, { partner: 'x', level: 'pin', role: 'held' });
  assert.ok(!('grappledBy' in d.status) && !('gold' in d));
  const sword = back.pack.gear.find((it) => it.id === 'old1');
  assert.equal(sword.craft, 'master');
  assert.deepEqual(sword.enchantments, ['drinking']);
  assert.ok(!('enchant' in sword) && !('quality' in sword));
  assert.deepEqual(back.battle.foes.t1.traits, { regrow: { mend: 1, stamina: 6 }, dodge: 1, resist: { magic: 0 } });
  // Attribute damage became harm by place (wounds.attrPlace): STR and DEX the arms (5 points), CON the torso (1).
  assert.ok(!('damage' in d) && !('bleeds' in d));
  assert.deepEqual(d.wounds.map((x) => [x.place, x.sev]).sort(), [['arms', B.Character.severityOf(d, 5)], ['torso', 1]]);
  assert.equal(back.supplies.bandages, 0, 'a mid-fight save held the dealt bandages in hand, not in the pool too');
});

test('supplies: dealt out of the pool for a fight, added back after; something gained meanwhile is kept', () => {
  const w = fresh();
  w.supplies.bandages = 4;
  World.loadSupplies(w);
  const inHand = () => World.party(w).reduce((t, c) => t + c.inventory.bandages, 0);
  assert.equal(w.supplies.bandages, 0);
  assert.equal(inHand(), 4);
  World.addGood(w, Object.keys(B.Content.world.items.goods).find((id) => B.Content.world.items.goods[id].engine === 'bandages'), 1);
  const gained = w.supplies.bandages;
  assert.ok(gained > 0);
  World.collectSupplies(w);
  assert.equal(w.supplies.bandages, 4 + gained);
  assert.equal(inHand(), 0);
});

test('save: a version-6 save folds hands into arms and feet into legs; two pieces on one place, the later comes off', () => {
  const w = fresh();
  const c = World.party(w)[0];
  const I = B.Items;
  c.armor = I.makeArmor('mail', null, 'average', { covers: ['torso'] });
  const sleeves = I.makeArmor('mail', null, 'average', { covers: ['arms'] });
  const gloves = I.makeArmor('plate', null, 'average', { covers: ['hands'] });
  const boots = I.makeArmor('leather', null, 'average', { covers: ['feet'] });
  c.pieces = [sleeves, gloves, boots];
  w.pack.gear.push(Object.assign(I.makeArmor('plate', null, 'average', { covers: ['hands', 'arms'] }), { id: 'packed' }));
  w.version = 6;
  const back = Save.deserialize(Save.serialize(w));
  const d = World.party(back)[0];
  assert.deepEqual(d.pieces.map((p) => p.covers), [['arms'], ['legs']], 'the gauntlets overlap the sleeves and come off');
  assert.ok(d.inventory.items.some((it) => it.id === gloves.id && it.covers[0] === 'arms'));
  assert.deepEqual(back.pack.gear.find((it) => it.id === 'packed').covers, ['arms']);
  for (const p of B.Character.armorPieces(d)) for (const l of B.Items.coversOf(p)) assert.ok(B.CONFIG.locations.order.includes(l));
});

test('save: a version-8 save (rounds and AP) comes onto the clock: a fight in progress starts the clock afresh, conditions count beats', () => {
  const w = World.create(World.presetParty(), { log: false });
  B.Battle.start(w, { foes: [{ monster: 'wolf' }] });
  const enc = w.battle.enc;
  for (const k of ['clock', 'tie', 'pending', 'committed', 'waits', 'now', 'beat', 'nextBeat']) delete enc[k];
  Object.assign(enc, { round: 3, phase: 'turn', order: enc.ids.slice(), turn: 1, ap: {}, apStart: {}, turnDone: {} });
  const c = World.party(w)[0];
  c.status.conds = [{ key: 'slowed', rounds: 2, mag: 1, src: null }];
  c.status.windUp = { key: 'x', round: 3 };
  w.version = 8;
  const back = Save.deserialize(Save.serialize(w));
  const e = back.battle.enc;
  assert.equal(back.version, Save.VERSION);
  assert.equal(e.phase, 'setup', 'the clock starts afresh');
  assert.ok(e.clock && e.pending && e.round === undefined && e.ap === undefined);
  const c2 = back.chars[c.id];
  assert.deepEqual(c2.status.conds[0].beats, 2);
  assert.equal(c2.status.windUp, undefined);
});

test('save: a place seen whole is saved as its size, a dungeon as the squares seen', () => {
  const w = fresh();
  const open = Object.entries(B.Content.world.places).find(([, p]) => p.open && p.world && p.map)[0];
  B.Explore.enter(w, open, '<');
  B.Explore.enter(w, 'temple_maze', '<');
  const json = JSON.parse(Save.serialize(w)).world.maps;
  assert.deepEqual(Object.keys(json[open].seen).sort(), ['all', 'h', 'w']);
  assert.equal(typeof json.temple_maze.seen.b, 'string');
  const back = Save.deserialize(Save.serialize(w));
  for (const id of [open, 'temple_maze']) assert.deepEqual(back.maps[id].seen, w.maps[id].seen, id);
});
