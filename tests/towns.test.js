// Walked towns (tools/citygen.js, tools/worldgen.js): a town is a record (data/places.yaml) laid into the overworld; the
// overworld's doors (`enter {location, town}`) open its locations, and anything sent to the town lands on its `at`.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { World, Explore, Content } = B;

const P = Content.world.places;
const towns = Object.entries(P).filter(([, p]) => p.kind === 'town' && p.at);
const doorsOf = (id) => { const out = []; for (const [pid, p] of Object.entries(P)) for (const d of Object.values(p.legend || {})) if (d.kind === 'enter' && d.town === id) out.push([pid, d]); return out; };

test('walked towns: laid ones exist, each door names one of its locations, each location has a door', () => {
  assert.ok(towns.length >= 1, 'at least one town is laid into the overworld');
  for (const [id, p] of towns) {
    const doors = new Set(doorsOf(id).map(([, d]) => d.location));
    for (const loc of doors) assert.ok(p.locations.some((l) => l.id === loc), `${id}: door into ${loc}`);
    for (const l of p.locations) assert.ok(doors.has(l.id), `${id}: no door into ${l.id}`);
  }
});

test('walked towns: in at its square, every door reached on foot, a step into one opens it', () => {
  for (const [id, t] of towns) {
    const w = World.create(World.presetParty(), { log: false });
    Explore.enter(w, id);
    assert.ok(w.explore, `${id}: walked, not a menu`);
    assert.equal(w.place, t.at.place);
    const start = { x: w.explore.x, y: w.explore.y };
    const g = Explore.here(w);
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      const c = Explore.peek(w, x, y);
      if (c.kind !== 'enter' || c.def.town !== id) continue;
      Object.assign(w.explore, start);
      const route = Explore.path(w, x, y);
      assert.ok(route.length > 0, `${id}: no way to the door at ${x},${y}`);
      let evs = [];
      for (const d of route) evs = evs.concat(Explore.go(w, d).events);
      const e = evs.find((v) => v.type === 'enter');
      assert.ok(e && e.def.location === c.def.location, `${id}: stepping into ${x},${y} opens ${c.def.location}`);
    }
  }
});

test('walked towns: leaving a dungeon for one puts you on its square in the overworld; a menu town is still a menu', () => {
  const w = World.create(World.presetParty(), { log: false });
  const [id, t] = towns[0];
  Explore.leave(w, id);
  assert.equal(w.place, t.at.place);
  assert.ok(w.explore);
  const menu = Object.entries(P).find(([, p]) => p.kind === 'town' && !p.at && !p.map);
  if (menu) { Explore.leave(w, menu[0]); assert.equal(w.place, menu[0]); assert.equal(w.explore, null); }
});

test('walked towns: townsfolk with a home are in that location; the rest stand on the streets', () => {
  for (const [id, p] of towns) {
    const homed = Object.values(Content.world.npcs).filter((n) => n.home && n.home.place === id);
    for (const n of homed) assert.ok(p.locations.some((l) => l.id === n.home.location));
    const onMap = [...new Set(doorsOf(id).map(([pid]) => pid))].flatMap((pid) => Object.values(P[pid].legend)).filter((d) => d.kind === 'npc');
    for (const d of onMap) assert.ok(Content.world.npcs[d.npc], `${id}: ${d.npc} is a person`);
  }
});
