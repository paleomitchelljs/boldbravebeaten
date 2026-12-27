// Two blows, three modes, and Ready (the user, 2026-12-25; CONFIG.blowModes): Thrust and Swing, each Quick, plain or
// Powerful; Ready sets a blow for the first foe to step into its reach. Numbers are best guesses, untuned.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load');
const { Character: C, Combat, Items, Enemies } = B;

function armed(name, type, side) {
  const c = C.newCharacter({ name, side, starterGear: false });
  const w = Items.makeWeapon(type);
  c.weapons.push(w); c.wield = w.id;
  c.base.CHA = 1;
  c.stamina = C.maxStamina(c);
  return c;
}
const blow = (c, motion, mode) => C.attackOptions(c).find((o) => o.motion === motion && o.mode === mode);

test('blows: each thrust and swing comes Quick, plain and Powerful; Quick is sooner, Powerful slower, dearer and exposed', () => {
  const c = armed('A', 'longsword');
  for (const m of ['thrust', 'twoHanded']) {
    const [q, n, p] = ['quick', 'normal', 'power'].map((mode) => blow(c, m, mode));
    assert.ok(q && n && p, m);
    assert.ok(q.ticks < n.ticks && n.ticks < p.ticks, `${m}: ticks`);
    assert.ok(q.stamina <= n.stamina && n.stamina < p.stamina, `${m}: stamina`);
    assert.ok(p.exposes && !n.exposes && !q.exposes, `${m}: a Powerful blow leaves block and parry closed`);
    assert.equal(q.label.split(' ')[0], 'Quick');
    assert.equal(p.label.split(' ')[0], 'Powerful');
  }
  assert.ok(!C.attackOptions(c).some((o) => o.motion === 'power'), 'no power motion');
  // A bow shoots, with no mode.
  const bow = armed('B', 'longbow');
  assert.deepEqual(C.attackOptions(bow).filter((o) => o.motion === 'shoot').map((o) => o.mode || null), [null]);
});

test('blows: Powerful helps blunt most and a point least; Quick costs blunt most and a point least', () => {
  const M = B.CONFIG.blowModes;
  assert.ok(M.power.damage.B > M.power.damage.S && M.power.damage.S > M.power.damage.P && M.power.damage.P >= 1);
  assert.ok(M.quick.damage.B < M.quick.damage.S && M.quick.damage.S < M.quick.damage.P && M.quick.damage.P <= 1);
  const mace = armed('M', 'flangedMace');
  const b = (mode) => blow(mace, 'swing', mode).damage[2];
  assert.ok(b('quick') < b('normal') && b('normal') < b('power'), 'a mace: blunt by mode');
});

test('blows: a Powerful swing cannot be parried; a Powerful thrust can; Quick is harder to meet', () => {
  const a = armed('A', 'longsword'), d = armed('D', 'longsword');
  const ps = { type: 'strike', actor: a.id, option: blow(a, 'twoHanded', 'power') };
  const pt = { type: 'strike', actor: a.id, option: blow(a, 'thrust', 'power') };
  assert.equal(Combat.defenseUnavailable(d, 'parry', ps, { [a.id]: a }, null), "Can't parry a Powerful swing");
  assert.equal(Combat.defenseUnavailable(d, 'parry', pt, { [a.id]: a }, null), null);
  const odds = (mode) => Combat.defenseOdds(d, 'dodge', 'thrust', a, blow(a, 'thrust', mode));
  assert.ok(odds('quick') < odds('normal') && odds('normal') < odds('power'), 'dodge: Quick hardest, Powerful easiest');
});

test('blows: a hand-and-a-half weapon swings two-handed when the off hand is free, one-handed with a shield', () => {
  const c = armed('A', 'longsword');
  assert.ok(C.attackOptions(c).some((o) => o.motion === 'twoHanded'));
  const s = armed('S', 'longsword');
  s.shield = Items.makeShield('round', 'wood', 'standard');
  assert.ok(C.attackOptions(s).some((o) => o.motion === 'swing'));
});

test('Ready: a blow set for a foe stepping into reach lands as they come, unasked', async () => {
  const a = armed('Spear', 'spear', 'party'), b = armed('Sword', 'shortsword', 'enemy');
  const chars = { [a.id]: a, [b.id]: b };
  const enc = Combat.createEncounter('t', [a.id, b.id], chars, 10, 3);
  enc.pos[a.id] = { x: 0, y: 1 }; enc.pos[b.id] = { x: 6, y: 1 };
  const rng = Enemies.makeRng(3);
  let asked = 0;
  const io = { roller: async (r) => Array.from({ length: r.count }, () => 1 + Math.floor(rng() * r.sides)), react: async (req) => { if (req.kind === 'opportunity') asked += 1; return null; } };
  await Combat.begin(enc, chars, io.roller, io);
  let readied = false;
  for (let i = 0; i < 8 && enc.phase === 'act' && !(readied && enc.log.some((l) => /as they come in/.test(l.text || ''))); i++) {
    const id = Combat.currentActor(enc);
    if (id === a.id) {
      const r = Combat.legalActions(enc, chars, id).other.find((o) => o.type === 'ready' && o.option.mode === 'normal' && o.option.motion === 'thrust');
      assert.ok(r, 'Ready is offered');
      await Combat.act(enc, chars, { actor: id, type: 'ready', option: r.option }, io);
      readied = true;
    } else {
      await Combat.act(enc, chars, { actor: id, type: 'move', to: { x: 2, y: 1 } }, io);
    }
  }
  assert.ok(readied);
  assert.ok(enc.log.some((l) => /Spear strikes at Sword as they come in/.test(l.text || '')), enc.log.slice(-6).map((l) => l.text).join('\n'));
  assert.equal(asked, 0, 'the readied blow needs no prompt');
});
