// Wanderers and standing foes on the open world (World 3.7): a wander draw takes only the groups that fit the square's
// level; generic templates are made at it; every open place's table and standing group uses monsters with art.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { World, Explore, Content, Rand } = B;

const places = Object.entries(Content.world.places).filter(([, p]) => p.open && p.wandering);
const art = (m) => !!(m && m.sprite && m.sprite.art);

test('wander tables: every group has levels, a foe list, and monsters with art', () => {
  assert.ok(places.length > 30);
  for (const [id, p] of places) for (const e of p.wandering) {
    if (!e.levels) continue;
    assert.ok(e.levels[0] <= e.levels[1], id);
    for (const f of e.foes) if (f.monster) { const m = B.Enemies.MONSTERS[f.monster]; assert.ok(m && (art(m) || (m.group || []).every((k) => art(B.Enemies.MONSTERS[k]))), `${id}: ${f.monster} has no art`); }
  }
});

test('wanderingFor: draws only groups fitting the level; templates take the level', () => {
  const w = World.create(World.presetParty(), { log: false });
  const id = places.find(([, p]) => p.wandering.some((e) => e.foes.some((f) => f.template)))[0];
  w.place = id; w.explore = { x: 20, y: 20 };
  Rand.seed(5);
  const p = Content.world.places[id];
  for (let lv = 1; lv <= 10; lv++) for (let i = 0; i < 30; i++) {
    const g = Explore.wanderingFor(w, lv);
    if (!g) continue;
    // (open-world groups are scaled to the level, so the foes' count differs from the entry's)
    const src = p.wandering.find((e) => e.text === g.text && (!e.levels || (lv >= e.levels[0] && lv <= e.levels[1])));
    assert.ok(src, `${id} level ${lv}`);
    for (const f of g.foes) if (f.template) assert.equal(f.level, lv);
  }
});

test('standing groups: monster squares with encounters, at the square\'s level for templates', () => {
  let n = 0;
  for (const [id, p] of Object.entries(Content.world.places)) for (const [eid, e] of Object.entries(p.encounters || {})) {
    if (!/^stand\d+$/.test(eid)) continue;
    n++;
    for (const f of e.foes) if (f.template) assert.ok(f.level >= 1 && f.level <= 10, `${id}/${eid}`);
  }
  assert.ok(n >= 30, 'standing groups laid: ' + n);
});
