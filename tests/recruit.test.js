// Recruits (start.yaml recruits): heroes waiting in the village who take a fallen member's place or fill an empty one.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { World } = B;

test('recruits: one takes a fallen member\'s place, not a living one\'s; a full party has no room', () => {
  const w = World.create(World.presetParty(), { log: false });
  w.gold = 500; World.setFlag(w, 'ibrati_lodge_standing');
  assert.deepEqual(World.recruits(w).map((r) => r.id), ['kalavar', 'jadier', 'crusader', 'spawnee']);
  assert.ok(World.recruit(w, 'jadier').ok && World.recruit(w, 'crusader').ok, 'four of six: room for two');
  assert.equal(World.recruit(w, 'kalavar').ok, false, 'six alive: no room');
  const lorc = w.partyIds[1];
  assert.equal(World.recruit(w, 'kalavar', lorc).ok, false, 'Lorc lives');
  w.chars[lorc].status.dead = true;
  const r = World.recruit(w, 'kalavar', lorc);
  assert.ok(r.ok);
  assert.equal(w.partyIds[1], r.char.id, 'in the fallen member\'s slot');
  assert.equal(w.partyIds.length, 6);
  assert.ok(w.fallen.includes(lorc));
  assert.deepEqual(World.recruits(w).map((x) => x.id).sort(), ['lorc', 'spawnee'], 'Kalavar no longer waiting; the fallen Lorc is back at home');
  assert.ok(World.recruits(w, World.homePlace(w)).some((x) => x.id === 'lorc'));
  assert.equal(World.recruit(w, 'kalavar', lorc).ok, false, 'already joined');
});

test('recruits (the user, 2026-11-09, for testing): the fallen come back to be recruited, at the party\'s level; a wipe raises them all', () => {
  const w = World.create(World.presetParty(), { log: false });
  for (const c of World.party(w)) { c.level = 4; }
  const [beren, lorc] = w.partyIds;
  w.chars[lorc].status.dead = true;
  const r = World.recruit(w, 'lorc', lorc);
  assert.ok(r.ok, r.reason);
  assert.equal(w.partyIds[1], r.char.id);
  assert.equal(r.char.level, 4, 'joins at the party\'s level');
  assert.equal(B.Character.featCount(r.char), 6, 'grown along the plan: 3 + 3 feats');
  for (const c of World.party(w)) c.status.dead = true;
  const back = B.Town.riseAgain(w);
  assert.ok(back.ok);
  assert.equal(World.living(w).length, w.partyIds.length, 'everyone back');
  assert.notEqual(w.partyIds[0], beren);
  assert.equal(World.party(w)[0].level, 4, 'at the level they fell at');
});

test('heroes start at level 1; their lists are a plan, and a level-10 hero holds twelve feats', () => {
  const C = B.Character;
  for (const h of World.heroes()) {
    const one = World.makeCharacter(h), ten = World.makeCharacter(Object.assign({}, h, { level: 10 }));
    assert.equal(one.level, 1, h.id);
    assert.equal(C.featCount(one), 3, h.id + ' at level 1');
    assert.equal(C.featCount(ten), 12, h.id + ' at level 10');
    assert.ok(C.skillsLeft(ten) <= 3, h.id + ' spends its skill points');
    const s = World.settle(h);
    assert.equal(s.feats.length, 3, 'settled to what they hold');
  }
});

test('recruits: every one can be made into a character with their gear', () => {
  for (const r of World.recruits(World.create(World.presetParty(), { log: false }))) {
    const w = World.create(World.presetParty().slice(0, 3), { log: false });
    w.gold = 500; World.setFlag(w, 'ibrati_lodge_standing'); World.setFlag(w, 'ritromgago_done');
    const res = World.recruit(w, r.id);
    assert.ok(res.ok, r.id + ': ' + res.reason);
    assert.ok(res.char.wield, r.id + ' holds a weapon');
  }
});

test('heroes: grown far enough, every one holds every feat in their plan (in order, within tier rules), and has an id and a blurb', () => {
  const { Character: C } = B;
  for (const h of World.heroes()) {
    const c = World.makeCharacter(Object.assign({}, h, { level: 20 }));
    assert.equal(C.featCount(c), new Set(h.feats).size === h.feats.length ? h.feats.length : C.featCount(c), `${h.name}: a listed feat could not be taken`);
    for (const f of h.feats) assert.ok(C.rank(c, f), `${h.name}: ${f} could not be taken`);
    assert.ok(h.id && h.blurb && !(h.place && !h.at), `${h.name}: id, blurb, and a square in the home place, if any`);
    assert.equal(!!h.pitch, !!(h.pool || h.place), `${h.name}: a pitch for those who wait somewhere, none for those on New Game only`);
  }
});

test('heroes who level train along their plan (World.growAlongPlan, sim/crawl.js --campaign): the same as made at that level', () => {
  for (const spec of World.heroes()) {
    const c = World.makeCharacter(Object.assign({}, spec, { level: 1 }));
    c.level = 5;
    World.growAlongPlan(c, spec);
    const made = World.makeCharacter(Object.assign({}, spec, { level: 5 }));
    assert.deepStrictEqual(c.feats, made.feats, spec.name + ': feats');
    assert.deepStrictEqual(c.skills, made.skills, spec.name + ': skills');
    const again = JSON.stringify([c.feats, c.skills]);
    World.growAlongPlan(c, spec); // nothing more to buy at the same level
    assert.strictEqual(JSON.stringify([c.feats, c.skills]), again, spec.name + ': twice');
  }
});

test('homes (World 3.6): each placed follower stands on a free walkable square in its home place; the pool waits at the start town', () => {
  const w = World.create([World.presetParty()[0]], { log: false, start: 'iitanii' });
  const by = Object.fromEntries(World.recruits(w).map((r) => [r.id, r]));
  const homes = { kalavar: 'bz_7_9', jadier: 'bz_2_7', jabiku: 'bz_2_7', crusader: 'bz_5_2', spawnee: 'bz_5_2' };
  for (const [id, pl] of Object.entries(homes)) {
    assert.equal(by[id].place, pl, id);
    const c = B.Explore.peek({ place: pl, maps: {} }, by[id].at[0], by[id].at[1]);
    assert.ok(!c.solid && !['enter', 'stairs', 'trap', 'door'].includes(c.kind), `${id} stands on open ground (${c.kind})`);
  }
  const town = B.Content.world.places.iitanii.at, seen = new Set();
  for (const id of ['lorc', 'cyrus']) {
    assert.equal(by[id].place, town.place, id + ' waits in the start town');
    assert.ok(Math.abs(by[id].at[0] - town.x) <= 8 && Math.abs(by[id].at[1] - town.y) <= 8);
    assert.notDeepEqual(by[id].at, [town.x, town.y]);
    seen.add(by[id].at.join());
  }
  assert.equal(seen.size, 2, 'not on one square');
  assert.equal(by.beren, undefined, 'Beren is picked');
  const z = World.create([World.presetParty()[0]], { log: false, start: 'zhomelonga' });
  assert.equal(World.recruits(z, B.Content.world.places.zhomelonga.at.place).filter((r) => r.pool || ['lorc', 'cyrus'].includes(r.id)).length, 2);
});

test('New Game only (the user, 2026-12-30): a hero with no home can start, waits nowhere if not picked, and comes back if they fall', () => {
  const only = ['kalazar', 'ishicktisha', 'krishina'], by = Object.fromEntries(World.heroes().map((h) => [h.id, h]));
  const w = World.create(World.presetParty(), { log: false });
  for (const id of only) {
    assert.ok(by[id], id + ' is on New Game');
    assert.ok(!World.recruits(w).some((r) => r.id === id), id + ' waits nowhere');
    assert.equal(World.recruit(w, id).ok, false, id + ' cannot be taken on later');
  }
  const p = World.create(only.map((id) => by[id]), { log: false });
  const fell = p.partyIds[0];
  p.chars[fell].status.dead = true;
  assert.deepEqual(World.recruits(p, World.homePlace(p)).filter((r) => only.includes(r.id)).map((r) => r.id), ['kalazar'], 'the fallen waits at home');
  assert.ok(World.recruit(p, 'kalazar', fell).ok);
  for (const c of World.party(p)) c.status.dead = true;
  assert.equal(World.respawnAll(p).length, 3, 'a wipe raises all three');
});

test('join conditions (World 3.6): a flag, a fee or a price gates the recruit; the fallen come back unasked', () => {
  const w = World.create([World.presetParty()[0]], { log: false });
  for (const id of ['crusader', 'jabiku']) {
    assert.equal(World.recruit(w, id).ok, false, id + ' blocked');
    assert.equal(World.recruits(w).find((r) => r.id === id).canJoin, false);
  }
  World.setFlag(w, 'ibrati_lodge_standing');
  assert.ok(World.recruit(w, 'crusader').ok, 'the Lodge stands: Crusader comes');
  w.gold = 100;
  assert.equal(World.recruit(w, 'kalavar').ok, false, 'not bought out');
  w.gold = 200;
  assert.ok(World.recruit(w, 'kalavar').ok);
  assert.equal(w.gold, 50, 'the fee is paid');
  const v = World.create([World.presetParty()[0]], { log: false });
  v.gold = 0; World.setFlag(v, 'kalavar_duel_won');
  assert.ok(World.recruit(v, 'kalavar').ok, 'won in the pit: no fee');
  assert.equal(v.gold, 0);
  const f = World.recruits(w).find((r) => r.id === 'jabiku');
  assert.equal(f.canJoin, false);
  w.recruited.crusader && (w.chars[w.recruited.crusader].status.dead = true);
  assert.ok(World.recruits(w).find((r) => r.id === 'crusader').canJoin, 'the fallen are not asked twice');
});

test('respawn (World 3.6): a wipe rises at home, not in Karvar; the fallen wait in the home town', () => {
  for (const start of ['isdi', 'zhomelonga']) {
    const w = World.create(World.presetParty(), { log: false, start });
    const at = B.Content.world.places[start].at;
    for (const c of World.party(w)) c.status.dead = true;
    const r = B.Town.riseAgain(w);
    assert.ok(r.ok);
    assert.deepEqual(World.homeGo(w), { to: at.place, arrive: { x: at.x, y: at.y } });
    const first = World.party(w)[0];
    assert.ok(!first.status.dead);
  }
  const w = World.create(World.presetParty().slice(0, 2), { log: false, start: 'zhomelonga' });
  w.chars[w.partyIds[1]].status.dead = true;
  const home = B.Content.world.places.zhomelonga.at.place;
  assert.ok(World.recruits(w, home).some((r) => r.id === w.chars[w.partyIds[1]].name.toLowerCase().split(' ')[0]), 'the fallen hero waits at home');
});
