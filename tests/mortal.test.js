// Mortal and destroyed wounds, the dying clock, the giant's fist and paralysis that opens the gaps but not the
// padding (combat-enhancement.md (git history) §1, §8, §10 and §20, as its Part III modified them; PROVISIONAL).
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../sim/lib.js');
const { C, Combat, Enemies, CONFIG } = L;
const G = L.B;

const mk = (arch, o) => { const c = L.build(arch, o); c.side = (o && o.side) || 'a'; return c; };
const mon = (id) => { const m = Enemies.makeMonster(id)[0]; m.side = 'b'; m.stamina = C.maxStamina(m); return m; };
const strikes = (c) => C.attackOptions(c).filter((o) => !o.spell);
const sevAt = (h, n) => h.sevP.slice(n).reduce((t, x) => t + x, 0);

test('the severity bands run to 5; the boxes count a wound as at most 3', () => {
  const W = CONFIG.wounds;
  assert.deepEqual(W.severity, [1, 4, 7, 12, 20]);
  assert.equal(C.mortalSev(), 4);
  assert.equal(C.destroySev(), 5);
  const c = mk('sellsword', { level: 1 });
  assert.equal(C.severityOf(c, 11), 3);
  assert.equal(C.severityOf(c, 12), 4);
  assert.equal(C.severityOf(c, 20), 5);
  c.wounds.push({ place: 'legs', sev: 4, kind: 'cut', bleed: 0, pts: 12 });
  assert.equal(C.woundLoad(c), 3);
});

test('only a body bigger than a man destroys', () => {
  assert.equal(C.maxSevFrom(mk('heavy', { level: 5 })), 4);
  assert.equal(C.maxSevFrom(mon('hillGiant')), 5);
  assert.equal(C.maxSevFrom(null), 4, 'a trap or a spell tops out at mortal');
});

test('a mortal wound downs without a shock check and starts the clock; a mortal head wound kills', () => {
  const c = mk('sellsword', { level: 1 });
  const r = C.addWound(c, { place: 'torso', sev: 4, kind: 'point', bleed: 3, pts: 12 }, null);
  assert.ok(r.down && !r.dead && r.dying && !r.shock);
  assert.ok(C.isDying(c));
  assert.equal(c.status.dying, C.dyingBeats(c));
  const d = mk('sellsword', { level: 1 });
  const r2 = C.addWound(d, { place: 'head', sev: 4, kind: 'crush', bleed: 0, pts: 12 }, 10);
  assert.ok(r2.dead && d.status.dead);
});

test('destroyed: the torso is dead, a limb is lost and the body down and dying', () => {
  const a = mk('knight', { level: 10 });
  assert.ok(C.addWound(a, { place: 'torso', sev: 5, kind: 'crush', pts: 20 }, null).dead);
  const b = mk('knight', { level: 10 });
  const r = C.addWound(b, { place: 'arms', sev: 5, kind: 'crush', pts: 20 }, null);
  assert.ok(r.down && !r.dead && C.isDying(b));
  assert.ok(b.wounds[0].lost);
  assert.match(C.describeWounds(b)[0].does, /limb is gone/);
});

test('hero mode: a hero is never killed by a mortal wound, a destroyed body or the clock', () => {
  const c = mk('sellsword', { level: 1 });
  c.hero = true;
  const r = C.addWound(c, { place: 'head', sev: 5, kind: 'crush', pts: 20 }, null);
  assert.ok(r.down && !c.status.dead);
});

test('the dying clock runs a beat at a time and kills at none; mending below mortal stops it', () => {
  const a = mk('sellsword', { level: 1, side: 'a' }), b = mk('sellsword', { level: 1, side: 'b' });
  const chars = { [a.id]: a, [b.id]: b };
  const enc = Combat.createEncounter('t', [a.id, b.id], chars, 6, 3);
  C.addWound(a, { place: 'torso', sev: 4, kind: 'point', bleed: 2, pts: 12 }, null);
  const n = a.status.dying;
  assert.ok(n >= 2);
  for (let i = 1; i < n; i++) { Combat.beatBodies(enc, chars); assert.ok(!a.status.dead, `alive after ${i}`); }
  Combat.beatBodies(enc, chars);
  assert.ok(a.status.dead, 'dead when the clock runs out');
  assert.ok(enc.log.some((l) => /dies of the wound/.test(l.text)));
  const c = mk('sellsword', { level: 1, side: 'a' });
  chars[c.id] = c; enc.ids.push(c.id);
  C.addWound(c, { place: 'torso', sev: 4, kind: 'point', bleed: 2, pts: 12 }, null);
  C.mendWounds(c, 1, 1);
  assert.ok(!C.isDying(c) && c.status.dying == null, 'mended a step: no longer dying');
  for (let i = 0; i < 8; i++) Combat.beatBodies(enc, chars);
  assert.ok(!c.status.dead, 'mended below mortal, the clock stops');
});

test('after the fight: a dying body lives only if a friend standing mends the wound', async () => {
  const mkFight = () => {
    const a = mk('sellsword', { level: 1, side: 'a' }), f = mk('sellsword', { level: 1, side: 'a' }), b = mk('sellsword', { level: 1, side: 'b' });
    b.status.dead = true;
    const chars = { [a.id]: a, [f.id]: f, [b.id]: b };
    const enc = Combat.createEncounter('t', [a.id, f.id, b.id], chars, 6, 3);
    C.addWound(a, { place: 'torso', sev: 4, kind: 'point', bleed: 2, pts: 12 }, null);
    return { a, f, enc, chars };
  };
  let x = mkFight();
  await Combat.settleFallen(x.enc, x.chars, async () => [10]);
  assert.ok(!x.a.status.dead && !C.isDying(x.a), 'tended: lives');
  x = mkFight();
  await Combat.settleFallen(x.enc, x.chars, async () => [1]);
  assert.ok(x.a.status.dead, 'the Medicine fails: dies');
  x = mkFight();
  x.f.status.dead = true;
  await Combat.settleFallen(x.enc, x.chars, async () => [10]);
  assert.ok(x.a.status.dead, 'no one standing: dies');
});

test('the giant: one landed club blow (plain or Powerful) is mortal or worse on a plate knight of any level', () => {
  const g = mon('hillGiant');
  for (const lvl of [1, 10]) {
    const k = mk('knight', { level: lvl });
    for (const o of strikes(g).filter((x) => !x.unarmed && !x.ranged && x.mode !== 'quick')) {
      const h = Combat.computeHit(g, k, o, { margins: Combat.marginsUndefended(g, k, o, null) });
      assert.ok(sevAt(h, 4) > 0.99, `${o.label} on a level-${lvl} knight: mortal ${sevAt(h, 4)}`);
      assert.ok(h.downP > 0.99);
    }
  }
});

test('the giant\'s fist breaks bone without Heavy Hands (unarmed.minSize); a man\'s still only winds', () => {
  const g = mon('hillGiant');
  const punch = strikes(g).find((o) => o.unarmed === 'punch');
  assert.ok(punch && !punch.staminaOnly);
  const s = mk('sellsword', { level: 1 });
  const mine = strikes(s).find((o) => o.unarmed === 'punch');
  if (mine) assert.ok(mine.staminaOnly);
  const h = Combat.computeHit(g, mk('duelist', { level: 1 }), punch, { margins: Combat.marginsUndefended(g, mk('duelist', { level: 1 }), punch, null) });
  assert.ok(h.sev >= 1);
});

test('an unarmored body: a bare stab is mortal only on a vital wound', () => {
  const d = mk('duelist', { level: 1 }), t = mk('duelist', { level: 1 });
  const o = strikes(d).find((x) => x.motion === 'thrust');
  const h = Combat.computeHit(d, t, o, { margins: Combat.marginsUndefended(d, t, o, null) });
  assert.ok(Math.abs(sevAt(h, 4) - h.vitalP) < 1e-6, `mortal ${sevAt(h, 4)} vital ${h.vitalP}`);
  assert.ok(sevAt(h, 5) === 0, 'a man does not destroy');
});

test('§20: a paralyzed body opens its gaps, but the point still meets the padding', () => {
  const a = mk('knight', { level: 10 }), k = mk('knight', { level: 1 });
  const o = strikes(a).find((x) => x.motion === 'thrust');
  G.Conditions.add(k, 'paralyzed', { beats: 1 });
  const held = Combat.computeHit(a, k, o, { margin: 0, location: 'torso' });
  assert.equal(held.pierce, 'through', 'the gap is open');
  assert.ok(held.mitigated.P > 0, 'the padding still takes its share');
  G.Conditions.remove(k, 'paralyzed');
  const free = Combat.computeHit(a, k, o, { margin: 0, location: 'torso' });
  assert.equal(free.pierce, 'turned');
});
