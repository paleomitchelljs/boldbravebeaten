// The action grid (fixed buttons, 1-8; a tap does it) and autopilot: the player runs one hero, the AI the rest (the user, 2026-12-14/15).
const test = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./fakedom.js');
fake.install();
const B = require('./legacy.js');
for (const f of ['ui/dom', 'ui/dice', 'ui/views/roster', 'ui/views/battle', 'ui/game/art', 'ui/game/icons', 'ui/game/sprites', 'ui/game/tilemap', 'ui/game/mapview', 'ui/game/bits', 'ui/game/feattree', 'ui/game/game', 'ui/game/overlays', 'ui/game/charsheet',
  'ui/game/screens/title', 'ui/game/screens/create', 'ui/game/screens/town', 'ui/game/screens/explore', 'ui/game/screens/parley', 'ui/game/screens/battle']) require('../src/' + f + '.js');
const { UI, World, Rand, Combat, Battle } = B;
const Game = UI.Game;
const all = (sel) => fake.doc.getElementById('app').querySelectorAll(sel);
const find = (sel) => fake.doc.getElementById('app').querySelector(sel);

test('autopilot: one hero is the player\'s by default, the rest the AI\'s; toggles; the last stays the player\'s', () => {
  const chars = { a: { id: 'a', side: 'party', control: 'manual', status: {} }, b: { id: 'b', side: 'party', control: 'manual', status: {} }, c: { id: 'c', side: 'party', control: 'manual', status: {} }, pet: { id: 'pet', side: 'party', control: 'auto', status: {} }, f: { id: 'f', side: 'enemy', control: 'auto', status: {} } };
  for (const c of Object.values(chars)) Object.assign(c, { stamina: 10, wounds: [] });
  const t = { characters: chars, order: ['a', 'b', 'c', 'pet', 'f'], settings: {} };
  assert.deepEqual(Battle.manual(t), ['a'], 'default: the first hero');
  assert.equal(Battle.aiRuns(t, chars.a), false);
  assert.equal(Battle.aiRuns(t, chars.b), true);
  assert.equal(Battle.aiRuns(t, chars.pet), false, 'companions are control: auto, not autopilot\'s');
  assert.equal(Battle.aiRuns(t, chars.f), false, 'foes are not the rule\'s');
  assert.equal(Battle.setAutopilot(t, 'c', false), true);
  assert.deepEqual(Battle.manual(t), ['a', 'c']);
  assert.equal(Battle.setAutopilot(t, 'a', true), true);
  assert.equal(Battle.setAutopilot(t, 'c', true), false, 'the last one stays');
  assert.deepEqual(Battle.manual(t), ['c']);
  Battle.runOnly(t, 'b');
  assert.equal(Battle.lead(t), 'b');
  assert.equal(Battle.aiRuns(t, chars.c), true);
  const was = B.Character.isActive;
  B.Character.isActive = (c) => (c.id === 'b' ? false : was(c));
  try { assert.deepEqual(Battle.manual(t), ['a'], 'a hero down passes control to the first up'); } finally { B.Character.isActive = was; }
});

async function fight(setup, onHuman, max) {
  const realTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (f) => realTimeout(f, 0);
  try {
    Game.startBattle({ name: 'Bar', foes: [{ monster: 'wolf' }] });
    const w = Game.world;
    if (setup) setup(w);
    for (let i = 0; i < max && Game.screen === 'battle' && !Game.ui.result; i++) {
      await new Promise((r) => realTimeout(r, 0));
      assert.equal(Game.error, null, Game.error && Game.error.stack);
      if (Game.ui.reacting) { find('.popcard.react button.act.none').click(); continue; }
      const enc = w.battle && w.battle.enc;
      if (!enc || enc.phase !== 'act' || !Game.ui.bs || !Game.ui.bs.app) continue;
      const app = Game.ui.bs.app, ui = UI.Views.battleParts.bui(app), id = Combat.currentActor(enc);
      const c = app.state.characters[id];
      if (!c || c.side !== 'party' || ui.busy || UI.Views.battleParts.aiControlled(app, c)) continue;
      Game.render();
      if (onHuman(app, enc, id, c, ui) === 'stop') return;
    }
  } finally { globalThis.setTimeout = realTimeout; }
}

test('ui: the pane has weapon chips and eight fixed buttons; one tap of a blow does it', async () => {
  Rand.seed(5);
  Game.newGame(World.presetParty());
  for (const c of World.party(Game.world)) { c.control = 'manual'; c.orders = { ask: 'never' }; }
  let pressed = false;
  await fight(null, (app, enc, id, c, ui) => {
    const bar = all('.cmd-grid .cmd-tab');
    assert.equal(bar.length, 8, 'eight buttons');
    assert.deepEqual(bar.map((b) => b.querySelector('.nm').textContent), ['Thrust', 'Swing', 'Shoot', 'Cast', 'Maneuver', 'Gear', 'Other', 'Move']);
    assert.ok(!find('.cmd-body select') && !find('.cmd-go') && !find('.odds'), 'no dropdown, no Do-it, no odds');
    assert.ok(all('.cmd-weapons .wpn-chip').length >= 1, 'the weapons at the top');
    const model = Game.ui.bs.sync.model;
    const k = ['thrust', 'swing'].find((x) => model.list(x).length === 1 && model.list(x)[0].affordable);
    if (!k) { find('.cmd-foot .end').click(); return; }
    const before = enc.decls.length + (ui.lastDecl ? Object.keys(ui.lastDecl).length : 0);
    bar[k === 'swing' ? 1 : 0].click();
    pressed = (ui.busy || enc.decls.length + (ui.lastDecl ? Object.keys(ui.lastDecl).length : 0) > before || Combat.currentActor(enc) !== id);
    return 'stop';
  }, 3000);
  assert.ok(pressed, 'one press took the action');
});

test('ui: autopilot — the player is asked only for their hero; the AI acts for the others; taking over switches', async () => {
  Rand.seed(7);
  Game.newGame(World.presetParty());
  const w = Game.world;
  for (const c of World.party(w)) { c.control = 'manual'; c.orders = { ask: 'never' }; }
  const heroes = World.party(w).map((c) => c.id);
  assert.deepEqual(Battle.manual(w), [heroes[0]], 'a new game: one hero the player\'s');
  const asked = new Set();
  let switched = false;
  await fight(null, (app, enc, id) => {
    asked.add(id);
    assert.equal(id, Battle.lead(app.state), 'only the lead is the player\'s');
    if (!switched && heroes[1] && World.party(w).find((c) => c.id === heroes[1])) {
      Battle.runOnly(w, heroes[1]);
      switched = true;
      assert.equal(UI.Views.battleParts.aiControlled(app, app.state.characters[heroes[0]]), true, 'the old lead goes to the AI');
    }
    find('.cmd-foot .end').click();
  }, 4000);
  assert.ok(asked.size >= 1, 'the player led someone');
  assert.ok(switched, 'the lead was switched');
  const enc = w.battle ? w.battle.enc : Game.ui.fight.enc;
  const never = heroes.slice(2);
  assert.ok(never.length && enc.decls.some((d) => never.includes(d.actor)), 'a hero who never led acted (by the AI)');
  for (const id of never) assert.ok(!asked.has(id), 'and was never the player\'s');
});

test('ui: a prone hero has Stand up at the pane\'s top; wounds are one short chip', async () => {
  Rand.seed(9);
  Game.newGame(World.presetParty());
  const w = Game.world;
  w.settings.manual = World.party(w).map((c) => c.id);
  for (const c of World.party(w)) { c.control = 'manual'; c.orders = { ask: 'never' }; B.Character.addWound(c, { place: 'arms', sev: 2 }); }
  let seen = false;
  await fight((ww) => { for (const c of World.party(ww)) c.status.prone = true; UI.Views.battleParts.bui(Game.ui.bs.app).cmd = null; }, (app, enc, id, c, ui) => {
    if (!c.status.prone) { find('.cmd-foot .end').click(); return; }
    assert.match(find('.stand-up').textContent, /Stand up/);
    const chip = find('.cmd-head .wound-chip');
    assert.ok(chip && /^Wounds \d+\/\d+$/.test(chip.textContent), 'the wound chip is short');
    assert.ok(find('.cmd-head .prone-chip'), 'prone marked');
    find('.stand-up').click();
    seen = true;
    return 'stop';
  }, 3000);
  assert.ok(seen);
});
