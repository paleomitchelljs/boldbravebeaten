// Site names (ISSUES F1): worldgen writes each named site's footprint into the places it touches; Explore.siteAt
// names the one under a square, for the explore screen's title.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { Explore } = B;

test('a square inside a named site is named; outside, none', () => {
  const p = B.Content.world.places.bz_6_5;
  assert.ok(p.sites && p.sites.length, 'bz_6_5 carries sites');
  const [x, y, w, h] = p.sites[0].box;
  assert.equal(Explore.siteAt(p, x + Math.floor(w / 2), y + Math.floor(h / 2)), 'Ntaba, the lost temple');
  assert.equal(Explore.siteAt(p, x - 1, y), null);
  assert.equal(Explore.siteAt({}, 0, 0), null);
});

test('walked towns are named by their records', () => {
  const named = Object.values(B.Content.world.places).flatMap((p) => p.sites || []).map((s) => s.name);
  assert.ok(named.length >= 20, `${named.length} site names`);
});
