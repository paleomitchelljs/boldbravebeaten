// Life spells (the user, 2026-11-01; named spells, docs/magic/OVERHAUL.md M2): Heal, Mending Circle, Drain Life (withers
// the target, heals the caster), Lifegift (the caster's own life to an ally), Blight Touch (withers at arm's reach).
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const Clock = require('./clock');
const { World, Combat, Enemies, Magic, AI, Character: C } = B;

const noReact = async () => null;
// Dice: the caster's d10s come up 10, everyone else's 1 (every contest won, no backlash).
const io = (casterId) => ({ roller: async (req) => Array.from({ length: req.count }, () => (req.actorId === casterId ? 10 : 1)), react: noReact });

// Jabiku and the given foes (generated scalewards by default) on a 9 x 5 floor, Jabiku first to act.
async function table(foeAt, opts) {
  const w = World.create(World.presetParty(), { log: false });
  const party = World.active(w);
  const jab = party.find((c) => c.name === 'Jabiku');
  const ally = party.find((c) => c.name === 'Beren');
  const foes = foeAt.map(() => Enemies.makeMonster('scaleward', {})[0]);
  foes.forEach((f) => { f.side = 'enemy'; });
  const ids = [jab.id, ally.id].concat(foes.map((f) => f.id));
  const chars = Object.fromEntries([jab, ally].concat(foes).map((c) => [c.id, c]));
  const enc = Combat.createEncounter('t', ids, chars, 9, 5);
  enc.pos[jab.id] = { x: 4, y: 2 };
  enc.pos[ally.id] = (opts && opts.allyAt) || { x: 0, y: 0 };
  foeAt.forEach((p, i) => { enc.pos[foes[i].id] = p; });
  await Clock.start(enc, chars, async (req) => Array.from({ length: req.count }, () => (req.actorId === jab.id ? 10 : 1)));
  Clock.actNow(enc, jab.id);
  return { enc, chars, jab, ally, foes };
}
const spell = (c, label) => Magic.spellOptions(c).find((o) => o.label === label);
const teach = (c) => { c.spells = c.spells.concat('blight_touch'); Magic.addPrep(c, 'blight_touch', 0, 3); };
const cast = (enc, chars, jab, o, where) => Clock.act(enc, chars, Object.assign({ actor: jab.id, type: o.kind === 'strike' ? 'strike' : 'cast', option: o }, where), io(jab.id));

test('life words: Jabiku knows Heal, Mending Circle, Drain Life, Lifegift and Raise Dead (three preps)', () => {
  const w = World.create(World.presetParty(), { log: false });
  const jab = World.active(w).find((c) => c.name === 'Jabiku');
  const labels = Magic.spellOptions(jab).map((o) => o.label).sort();
  assert.deepEqual(labels, ['Drain Life', 'Heal', 'Lifegift', 'Mending Circle', 'Raise Dead']);
  assert.deepEqual([Magic.prepCount(jab, 'raise_dead'), Magic.prepCount(jab, 'heal')], [3, B.CONFIG.magic.prep.start]);
  assert.equal(C.skill(jab, 'arcane'), 5);
  teach(jab);
  assert.deepEqual([spell(jab, 'Blight Touch').minRange, spell(jab, 'Blight Touch').maxRange], [1, 1]);
});

test('life words: Jabiku raises a fallen foe as a skeleton on the party\'s side', async () => {
  const { enc, chars, jab, foes } = await table([{ x: 6, y: 2 }, { x: 8, y: 4 }]);
  foes[0].status.dead = true;
  assert.equal(await cast(enc, chars, jab, spell(jab, 'Raise Dead'), { at: { x: 6, y: 2 } }), null);
  const risen = Object.values(enc.extra || {})[0];
  assert.ok(risen && risen.monster === 'skeleton' && risen.side === jab.side);
  assert.equal(Magic.prepCount(jab, 'raise_dead'), 2);
});

test('life words: Drain Life withers the target and mends the caster by what it took', async () => {
  const { enc, chars, jab, foes } = await table([{ x: 5, y: 2 }]);
  jab.wounds.push({ place: 'torso', sev: 1, kind: 'cut', bleed: 0, pts: 1 });
  const before = C.woundLoad(foes[0]);
  assert.equal(await cast(enc, chars, jab, spell(jab, 'Drain Life'), { target: foes[0].id }), null);
  assert.ok(C.woundLoad(foes[0]) > before, 'the target withers (a wound)');
  assert.equal(C.woundLoad(jab), 0, 'the caster\'s wound mends');
  assert.ok(enc.log.some((l) => /draws in what the spell took/.test(l.text)));
});

test('life words: Lifegift gives the caster\'s own life: their wound mended, the caster\'s stamina paid', async () => {
  const { enc, chars, jab, ally } = await table([{ x: 0, y: 4 }], { allyAt: { x: 5, y: 2 } });
  ally.wounds.push({ place: 'torso', sev: 1, kind: 'cut', bleed: 0, pts: 1 });
  ally.stamina = 0; C.updateCondition(ally); // collapsed
  const st = jab.stamina;
  const gift = spell(jab, 'Lifegift');
  assert.equal(await cast(enc, chars, jab, gift, { target: ally.id }), null);
  assert.equal(C.woundLoad(ally), 0, 'the wound mends');
  assert.ok(ally.stamina > 0 && !ally.status.unconscious, 'the rest is stamina, which wakes them');
  assert.equal(st - jab.stamina, Math.ceil(gift.spell.magnitude / 2) * B.CONFIG.magic.transfer.staminaPerCON, 'half the magnitude in points of life, paid in the caster\'s stamina');
});

test('life words: Lifegift calls back an ally newly dead, and the AI reaches for it', async () => {
  const { enc, chars, jab, ally } = await table([{ x: 0, y: 4 }], { allyAt: { x: 5, y: 2 } });
  for (let i = 0; i <= C.boxes(ally); i++) C.addWound(ally, { place: 'torso', sev: 1, kind: 'cut', bleed: 0, pts: 1 }, null);
  assert.ok(ally.status.dead);
  ally.status.diedBeat = enc.beat;
  const legal = Combat.legalActions(enc, chars, jab.id);
  const give = legal.spells.find((o) => o.label === 'Lifegift');
  assert.ok(give.targets.some((t) => t.id === ally.id && t.inReach), 'the body is a target');
  assert.ok(!give.targets.some((t) => t.id === jab.id), 'never the caster');
  const d = AI.choose(enc, chars, jab.id, () => 0.9);
  assert.equal(d.type, 'cast');
  assert.equal(d.option.spell.shape, 'give');
  assert.equal(await Clock.act(enc, chars, d, io(jab.id)), null);
  assert.ok(!ally.status.dead && !C.isActive(ally), 'alive, and down still');
});

test('life words: Mending Circle heals all round an ally', async () => {
  const { enc, chars, jab, ally } = await table([{ x: 8, y: 4 }], { allyAt: { x: 3, y: 2 } }); // a foe far off: the fight goes on
  teach(jab);
  ally.stamina = 5; jab.stamina -= 10;
  const mine = jab.stamina;
  assert.equal(await cast(enc, chars, jab, spell(jab, 'Mending Circle'), { target: ally.id }), null);
  assert.ok(ally.stamina > 5 && jab.stamina > mine, 'the ally and the caster beside them');
});

test('life words: the AI, hurt and beside a foe, drains it', async () => {
  const { enc, chars, jab, foes } = await table([{ x: 5, y: 2 }]);
  jab.wounds.push({ place: 'torso', sev: 2, kind: 'cut', bleed: 0, pts: 4 });
  jab.stamina = Math.floor(C.maxStamina(jab) / 3);
  const d = AI.choose(enc, chars, jab.id, () => 0.9);
  assert.equal(d.type, 'cast');
  assert.equal(d.option.label, 'Drain Life');
  assert.ok(d.target === foes[0].id || d.at);
});
