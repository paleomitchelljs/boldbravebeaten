// An attack at a foe out of reach closes in first, then lands when the fighter's clock comes up (the user, 2026-12-12).
const test = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./fakedom.js');
fake.install();
const B = require('./legacy.js');
for (const f of ['ui/dom', 'ui/dice', 'ui/views/roster', 'ui/views/battle', 'ui/game/art', 'ui/game/icons', 'ui/game/sprites', 'ui/game/tilemap', 'ui/game/mapview', 'ui/game/bits', 'ui/game/feattree', 'ui/game/game', 'ui/game/overlays', 'ui/game/charsheet',
  'ui/game/screens/title', 'ui/game/screens/create', 'ui/game/screens/town', 'ui/game/screens/explore', 'ui/game/screens/parley', 'ui/game/screens/battle']) require('../src/' + f + '.js');
const { UI, World, Rand, Combat } = B;
const Game = UI.Game;
const find = (sel) => fake.doc.getElementById('app').querySelector(sel);

test('ui: a strike at a foe out of reach moves into reach and then strikes', async () => {
  Rand.seed(11);
  Game.newGame(World.presetParty());
  const w = Game.world;
  for (const c of World.party(w)) { c.control = 'manual'; c.orders = { ask: 'never' }; }
  const realTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (f) => realTimeout(f, 0);
  let closed = null, struck = false;
  try {
    Game.startBattle({ name: 'Approach', foes: [{ monster: 'wolf' }] });
    for (let i = 0; i < 4000 && Game.screen === 'battle' && !Game.ui.result && !struck; i++) {
      await new Promise((r) => realTimeout(r, 0));
      assert.equal(Game.error, null, Game.error && Game.error.stack);
      if (Game.ui.reacting) { find('.popcard.react button.act.none').click(); continue; }
      const enc = w.battle && w.battle.enc;
      if (!enc || enc.phase !== 'act' || !Game.ui.bs || !Game.ui.bs.app) continue;
      const app = Game.ui.bs.app, ui = UI.Views.battleParts.bui(app), id = Combat.currentActor(enc);
      const c = app.state.characters[id];
      if (!c || c.side !== 'party' || ui.busy) continue;
      const last = ui.lastDecl && ui.lastDecl[id];
      if (closed && id === closed && last && last.type === 'strike') { struck = true; break; }
      const sync = Game.ui.bs.sync, e = sync && sync.entry;
      if (!closed && e && e.kind === 'strike' && e.targets) {
        const far = e.targets.find((t) => !t.inReach && !t.unseen && t.distance > 1 && app.state.characters[t.id].side !== 'party');
        if (far) {
          ui.cmd.target = far.id;
          Game.render();
          const go = find('.cmd-go button.primary');
          assert.match(go.textContent, /Close in/); assert.match(go.textContent, /move \d+t/);
          const before = Object.assign({}, enc.pos[id]);
          go.click();
          await new Promise((r) => realTimeout(r, 0));
          assert.notDeepEqual(enc.pos[id], before, 'moved');
          closed = id;
          continue;
        }
      }
      if (closed !== id) find('.cmd-foot .end') && find('.cmd-foot .end').click();
    }
    assert.ok(closed, 'a hero closed in on a far foe');
    assert.ok(struck, 'and struck when its clock came up');
  } finally { globalThis.setTimeout = realTimeout; }
});
