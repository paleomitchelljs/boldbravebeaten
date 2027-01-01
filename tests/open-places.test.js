// Outdoors and its edges (the user, 2026-11-02): an open place hides nothing; a way out on the map's edge has its road
// running on past the edge, which a click can aim at. The open world (data/outdoors.yaml, tools/worldgen.js): every
// square on an edge that can be walked off leads into the place next door, onto the square across from it.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { World, Explore, Content } = B;

const start = World.startGo();
const home = start.to;

test('open places: the whole map is seen on arrival; a dungeon still starts dark', () => {
  const w = World.create(World.presetParty(), { log: false });
  Explore.enter(w, home, start.arrive);
  const g = Explore.here(w), ms = World.mapState(w, w.place);
  assert.equal(Object.keys(ms.seen).length, g.w * g.h);
  Explore.enter(w, 'ember_hall', 'L');
  const h = Explore.here(w);
  assert.ok(Object.keys(World.mapState(w, w.place).seen).length < h.w * h.h / 2);
});

test('edge exits: found on the edge, with the way they lead off; the road runs three squares past', () => {
  const ex = Explore.exits(home), g = Explore.grid(home);
  assert.ok(ex.length > 20, 'an open place is open along most of its edges');
  for (const e of ex) assert.ok(e.dx ? e.x === (e.dx === 1 ? g.w - 1 : 0) : e.y === (e.dy === 1 ? g.h - 1 : 0));
  const e = ex.find((q) => q.dx === 1);
  assert.equal(Explore.beyond(home, e.x + 3, e.y).x, e.x);
  assert.equal(Explore.beyond(home, e.x + 4, e.y), null, 'only three squares out');
  assert.ok(Explore.beyond(home, e.x - 3, e.y) === null, 'only beyond the edge');
});

test('the open world: every way across has one back, square for square', () => {
  const places = Content.world.places;
  for (const [id, p] of Object.entries(places)) {
    if (!p.world) continue;
    const g = Explore.grid(id);
    for (const e of Explore.exits(id)) {
      const def = g.legend[g.rows[e.y][e.x]];
      if (!def) continue;   // a corner: the next test
      if (!places[def.to].world) continue;
      const o = Explore.grid(def.to);
      const x = e.dx ? (e.dx === 1 ? 0 : o.w - 1) : e.x, y = e.dy ? (e.dy === 1 ? 0 : o.h - 1) : e.y;
      const back = o.legend[o.rows[y][x]];
      assert.ok(back && back.kind === 'stairs' && back.to === id, `${id} (${e.x},${e.y}) faces a way back in ${def.to}`);
      assert.ok(o.rows[y].includes(def.at) || o.rows.some((r) => r.includes(def.at)), `${def.to} has ${def.at}`);
    }
  }
});

test('the open world: open ground facing open ground over an edge crosses, corners too, onto the square facing it', () => {
  const places = Content.world.places, w = World.create(World.presetParty(), { log: false });
  const open = (id, x, y) => { const g = Explore.grid(id), gr = Explore.groundOf(g.rows[y][x]), def = g.legend[g.rows[y][x]]; return gr ? gr.walk !== false && !gr.wall : !!def && def.kind === 'stairs' && !!def.edge; };
  let corners = 0;
  for (const [id, p] of Object.entries(places)) {
    if (!p.world || !p.open) continue;
    const g = Explore.grid(id);
    for (let d = 0; d < 4; d++) {
      const [dx, dy] = Explore.DIRS[d], to = Explore.placeAt(p.world[0] + dy, p.world[1] + dx);
      if (!to) continue;
      for (let k = 0; k < g.w; k++) {
        const x = dx ? (dx > 0 ? g.w - 1 : 0) : k, y = dy ? (dy > 0 ? g.h - 1 : 0) : k;
        const tx = (x + dx + g.w) % g.w, ty = (y + dy + g.h) % g.h;
        if (!open(id, x, y) || !open(to, tx, ty)) continue;
        const off = Explore.wayOff(id, x, y, d);
        assert.ok(off && off.to === to, `${id} (${x},${y}) crosses into ${to}`);
        if (k && k < g.w - 1) continue;
        corners++;
        Explore.enter(w, to, off.at, { place: id, x, y });
        assert.deepEqual([w.place, w.explore.x, w.explore.y], [to, tx, ty], `${id} (${x},${y})`);
        assert.ok(Explore.wayOff(to, tx, ty, (d + 2) % 4), 'and back');
        assert.ok(Explore.exits(id).some((e) => e.x === x && e.y === y && e.d === d), 'a click past it finds it');
      }
    }
  }
  assert.ok(corners > 100, `${corners} corners`);
});

test('the open world: off an edge you come in across from where you left, not at the first way back', () => {
  const w = World.create(World.presetParty(), { log: false });
  Explore.enter(w, home, 'I');
  const ex = Explore.exits(home).filter((e) => e.dy === -1);
  for (const e of [ex[0], ex[ex.length - 1]]) {
    Explore.enter(w, home, 'I');
    const def = Explore.wayOff(home, e.x, e.y, e.d);
    Explore.enter(w, def.to, def.at, { place: home, x: e.x, y: e.y });
    assert.equal(w.place, def.to);
    assert.deepEqual([w.explore.x, w.explore.y], [e.x, Explore.here(w).h - 1]);
  }
  // Without where you came from, the first square of the arrival letter.
  const def = Explore.wayOff(home, ex[0].x, ex[0].y, ex[0].d);
  Explore.enter(w, def.to, def.at);
  assert.deepEqual([w.explore.x, w.explore.y], [Explore.findChar(def.to, def.at).x, Explore.findChar(def.to, def.at).y]);
});

test('the open world: stepping onto a way across asks nothing; a step on off the edge crosses', () => {
  const w = World.create(World.presetParty(), { log: false });
  Explore.enter(w, home, 'I');
  const g = Explore.here(w), e = Explore.exits(home).find((q) => q.dx === 1);
  // Stand one square in from the way across, facing it.
  Explore.enter(w, home, 'I');
  Object.assign(w.explore, { x: e.x - 1, y: e.y, dir: 1 });
  assert.equal(Explore.DIRS[1][0], 1, 'direction 1 is east');
  const on = Explore.move(w, 0);
  assert.ok(on.moved, 'onto the way across');
  assert.ok(!on.events.some((v) => v.type === 'stairs'), 'no prompt on the edge');
  const off = Explore.move(w, 0);
  assert.equal(off.moved, false);
  const cross = off.events.find((v) => v.type === 'cross');
  assert.ok(cross, 'a step off the edge crosses');
  assert.equal(cross.def.to, g.legend[g.rows[e.y][e.x]].to);
});

test('the open world: past a place\'s edge lies the next place\'s land, as that place has it', () => {
  const p = Content.world.places[home], g = Explore.grid(home);
  const east = Explore.placeAt(p.world[0], p.world[1] + 1), o = Explore.grid(east);
  for (let y = 0; y < g.h; y += 7) {
    const c = Explore.across(home, g.w + 2, y), ch = o.rows[y][2], def = o.legend[ch];
    if (def) { if (def.kind === 'prop' && def.sprite !== 'none') assert.equal(c.kind, 'prop'); continue; }
    assert.equal(c.ch, ch, `square 2,${y} of ${east}`);
  }
  // Off the open world altogether: the sea.
  assert.equal(Explore.across(home, -1000, 0).kind, 'water');
});

test('the open world: a square past the edge is drawn as the place beside draws it (no shift on crossing)', () => {
  // Per-square picks (ground variants, scatter, jitter) are keyed on open-world squares (Explore.origin), not the
  // place's own: walking along an edge, ground and props neither moved nor re-rolled at each crossing (the user, 2026-12-16).
  const G = globalThis.BBB; G.UI = G.UI || {}; require('../src/ui/game/tilemap.js');
  const Tm = G.UI.Tilemap, p = Content.world.places[home], east = Explore.placeAt(p.world[0], p.world[1] + 1);
  const scene = (id) => {
    const w = World.create(World.presetParty(), { log: false });
    Explore.enter(w, id, Object.keys(Content.world.places[id].legend).find((k) => Content.world.places[id].legend[k].kind === 'stairs'));
    const g = Explore.here(w);
    return { g, sc: { w: g.w, h: g.h, worldAt: Explore.origin(id), cell: (x, y) => Explore.peek(w, x, y), outside: (x, y) => Explore.across(id, x, y) } };
  };
  const a = scene(home), b = scene(east), ts = Tm.tileset(p.look.tileset), W = a.g.w;
  assert.equal(Explore.origin(east).x - Explore.origin(home).x, W);
  // Columns 3..8 of the east place, planned with a margin either side, from each place.
  const strip = (tp, dx) => ['base', 'decor'].map((k) => tp[k].filter((c) => c.x + dx >= 3 && c.x + dx <= 8 && c.y >= 3 && c.y <= 20)
    .map((c) => JSON.stringify(Object.assign({}, c, { x: c.x + dx }))).sort().join('\n'));
  const fromHome = strip(Tm.planTiles(a.sc, ts, W, 0, W + 11, 23), -W), fromEast = strip(Tm.planTiles(b.sc, ts, 0, 0, 11, 23), 0);
  assert.equal(fromHome[0], fromEast[0], 'ground');
  assert.equal(fromHome[1], fromEast[1], 'decor');
});

test('the open world: no cliff set (a canopy, the red cliff) is drawn under another terrain\'s squares', () => {
  // A cliff set counts the squares of terrains ranked after it as its own upper ground (so stacked tiers run under one
  // another). Unrelated ones must not: the red cliff drew its face under the jungle canopy, showing at its corners.
  const G = globalThis.BBB; G.UI = G.UI || {}; require('../src/ui/game/tilemap.js');
  const Tm = G.UI.Tilemap, under = {};
  for (const [id, pl] of Object.entries(Content.world.places)) {
    if (!pl.world) continue;
    const w = World.create(World.presetParty(), { log: false });
    Explore.enter(w, id, Object.keys(pl.legend).find((k) => pl.legend[k].kind === 'stairs'));
    const g = Explore.here(w), sc = { w: g.w, h: g.h, cell: (x, y) => Explore.peek(w, x, y) }, ts = Tm.tileset(pl.look.tileset);
    for (const c of Tm.planTiles(sc, ts, 0, 0, g.w - 1, g.h - 1).corner) {
      if (!ts.terrains[c.t].cliffTiles) continue;
      // A tier built on the cliff (a ledge `over` it) has the cliff under it, as it should.
      const on = (t) => { for (let d = ts.terrains[t]; d; d = d.over && ts.terrains[d.over]) if (d.over === c.t || d.name === c.t) return true; return t === c.t; };
      if (![[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([dx, dy]) => on(Tm.terrainAt(sc, ts, c.x + dx, c.y + dy)))) under[`${id} ${c.t}`] = (under[`${id} ${c.t}`] || 0) + 1;
    }
  }
  assert.deepEqual(under, {});
});

test('levelAt: a door pocket holds its level within r and blends to the place level by fade', () => {
  const p = { level: 2, pockets: [{ at: [10, 10], level: 6, r: 12, fade: 24 }] };
  assert.equal(Explore.levelAt(p, 10, 10), 6);
  assert.equal(Explore.levelAt(p, 22, 10), 6);
  assert.equal(Explore.levelAt(p, 28, 10), 4);
  assert.equal(Explore.levelAt(p, 34, 10), 2);
  assert.equal(Explore.levelAt({ level: 3 }, 5, 5), 3);
  assert.equal(Explore.levelAt({ level: 3, pockets: [{ at: [0, 0], level: 2, r: 12, fade: 24 }] }, 0, 0), 2);
});
