// Towns laid on the overworld (tools/worldgen.js makeTown, makePlan): every place in one can be walked to.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { Content, Explore } = B, W = Content.world.places;

// Walk the open world from a town's `at`, over place edges, `far` squares at most; the doors met.
function doorsFrom(at, far = 60) {
  const pos = (p, x, y) => { const [r, c] = W[p].world; return [c * 64 + x, r * 64 + y]; };
  const byCell = new Map(Object.entries(W).filter(([, p]) => p.world && p.map).map(([id, p]) => [p.world.join(), id]));
  const cell = (gx, gy) => { const id = byCell.get([Math.floor(gy / 64), Math.floor(gx / 64)].join()); return id && Explore.peek({ place: id, maps: {} }, gx % 64, gy % 64); };
  const [sx, sy] = pos(at.place, at.x, at.y), q = [[sx, sy]], seen = new Set([sx + ',' + sy]), doors = new Map();
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny, c = cell(nx, ny);
      if (!c || seen.has(k) || Math.abs(nx - sx) + Math.abs(ny - sy) > far) continue;
      if (c.kind === 'enter') { doors.set(c.def.town + '/' + c.def.location, dy === -1); continue; }   // a door is not a way through
      if (c.solid || (c.kind === 'stairs' && !c.def.edge)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return doors;
}

test('towns: every location of a town on the overworld has a door you can walk to from its square', () => {
  let n = 0;
  for (const [id, p] of Object.entries(W)) {
    if (p.kind !== 'town' || !p.at || !W[p.at.place] || !W[p.at.place].world) continue;
    const doors = doorsFrom(p.at, 120); n++;
    for (const l of p.locations) assert.ok(doors.has(id + '/' + l.id), `${id}: no way to ${l.id}`);
  }
  assert.ok(n >= 30, `${n} towns`);
});

test('scatter: nothing that grows on land stands in the water', () => {
  const WET = new Set(['⋍', '≊', '~', '∽', '_']), OK = new Set(['searocks', 'seastack', 'seastones', 'reeds', 'desert_reeds', 'rocks', 'scar_rock']), bad = [];
  for (const [id, p] of Object.entries(W)) {
    if (!p.world || !p.map) continue;
    const used = new Set(p.map.join(''));
    for (const [c, d] of Object.entries(p.legend || {})) if (d.scatter && WET.has(d.on) && used.has(c) && !OK.has(d.sprite)) bad.push(`${id} ${d.sprite}`);
  }
  assert.deepEqual(bad, []);
});
