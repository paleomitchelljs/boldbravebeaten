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
const all = (sel) => fake.doc.getElementById('app').querySelectorAll(sel);

test('ui: a strike at a foe out of reach moves into reach and then strikes', async () => {
  Rand.seed(11);
  Game.newGame(World.presetParty());
  const w = Game.world;
  for (const c of World.party(w)) { c.control = 'manual'; c.orders = { ask: 'never' }; c.bar = B.ActionBar.preset(c, 'classic'); }
  w.settings.manual = World.party(w).map((c) => c.id);   // the player runs every hero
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
          ui.more = { [id]: true };   // the hero's own slots, under More
          Game.render();
          // The button of this blow (a tap does it), or its line in the button's list.
          const model = sync.model, k = model.types.findIndex(([x]) => x !== 'move' && model.list(x).includes(e));
          const before = Object.assign({}, enc.pos[id]);
          if (model.list(model.types[k][0]).length === 1) all('.ab-bar .ab-slot')[k].click();
          else { all('.ab-bar .ab-slot')[k].click(); Game.render(); all('.act-line').find((b) => b.querySelector('.nm').textContent === (e.short || e.label)).click(); }
          await new Promise((r) => realTimeout(r, 0));
          assert.notDeepEqual(enc.pos[id], before, 'moved');
          closed = id;
          continue;
        }
      }
      if (closed !== id) find('.cmd-foot .end') && find('.cmd-foot .end').click();
    }
    assert.ok(closed, 'a hero closed in on a far foe');
    // The blow may end the fight before the loop sees the turn: the fight's record says.
    const enc = w.battle ? w.battle.enc : Game.ui.fight && Game.ui.fight.enc;
    const mine = enc ? enc.decls.filter((d) => d.actor === closed) : [];
    if (!struck) struck = mine.findIndex((d) => d.type === 'strike') > mine.findIndex((d) => d.type === 'move');
    assert.ok(struck, 'and struck when its clock came up');
  } finally { globalThis.setTimeout = realTimeout; }
});
