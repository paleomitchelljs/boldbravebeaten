// The action bar (fixed buttons, 1-8) and lead mode: the player runs one hero, the AI the rest (the user, 2026-12-14).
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

test('lead: the lead is settings.lead while on their feet, else the first hero up; the AI runs the others', () => {
  const chars = { a: { id: 'a', side: 'party', control: 'manual', status: {} }, b: { id: 'b', side: 'party', control: 'manual', status: {} }, pet: { id: 'pet', side: 'party', control: 'auto', status: {} }, f: { id: 'f', side: 'enemy', control: 'auto', status: {} } };
  for (const c of Object.values(chars)) Object.assign(c, { stamina: 10, wounds: [] });
  const t = { characters: chars, order: ['a', 'b', 'pet', 'f'], settings: { command: 'party' } };
  assert.equal(Battle.aiRuns(t, chars.b), false, 'party mode: every hero is the player\'s');
  t.settings.command = 'lead';
  assert.equal(Battle.lead(t), 'a');
  assert.equal(Battle.aiRuns(t, chars.a), false);
  assert.equal(Battle.aiRuns(t, chars.b), true);
  assert.equal(Battle.aiRuns(t, chars.f), false, 'foes are not the lead rule\'s');
  t.settings.lead = 'b';
  assert.equal(Battle.lead(t), 'b');
  assert.equal(Battle.aiRuns(t, chars.a), true);
  const was = B.Character.isActive;
  B.Character.isActive = (c) => (c.id === 'b' ? false : was(c));
  try { assert.equal(Battle.lead(t), 'a', 'a lead who is down passes control on'); } finally { B.Character.isActive = was; }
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

test('ui: the action bar has eight fixed buttons; a second press of the chosen one does it', async () => {
  Rand.seed(5);
  Game.newGame(World.presetParty());
  for (const c of World.party(Game.world)) { c.control = 'manual'; c.orders = { ask: 'never' }; }
  let pressed = false;
  await fight(null, (app, enc, id, c, ui) => {
    const bar = all('.cmd-bar .cmd-tab');
    assert.equal(bar.length, 8, 'eight buttons');
    assert.deepEqual(bar.map((b) => b.textContent.replace(/\d$/, '')), ['Thrust', 'Swing', 'Shoot', 'Cast', 'Maneuver', 'Gear', 'Other', 'Move']);
    assert.ok(!find('.cmd-body select'), 'no dropdown in the pane');
    const model = Game.ui.bs.sync.model;
    const k = ['swing', 'thrust'].find((x) => model.by[x].some((e) => e.affordable));
    if (!k) { find('.cmd-foot .end').click(); return; }
    const btn = bar[k === 'swing' ? 1 : 0];
    btn.click();
    assert.equal(ui.cmd.type, k);
    Game.render();
    assert.ok(Game.ui.bs.sync.model.by[k].includes(Game.ui.bs.sync.entry), 'the chosen way is one of the button\'s');
    const before = enc.decls.length + (ui.lastDecl ? Object.keys(ui.lastDecl).length : 0);
    all('.cmd-bar .cmd-tab')[k === 'swing' ? 1 : 0].click();
    pressed = (ui.busy || enc.decls.length + (ui.lastDecl ? Object.keys(ui.lastDecl).length : 0) > before || Combat.currentActor(enc) !== id);
    return 'stop';
  }, 3000);
  assert.ok(pressed, 'the second press took the action');
});

test('ui: lead mode — the player is asked only for the lead; the AI acts for the others; taking over switches', async () => {
  Rand.seed(7);
  Game.newGame(World.presetParty());
  const w = Game.world;
  for (const c of World.party(w)) { c.control = 'manual'; c.orders = { ask: 'never' }; }
  w.settings.command = 'lead';
  const heroes = World.party(w).map((c) => c.id);
  w.settings.lead = heroes[0];
  const asked = new Set();
  let switched = false;
  await fight(null, (app, enc, id) => {
    asked.add(id);
    assert.equal(id, Battle.lead(app.state), 'only the lead is the player\'s');
    if (!switched && heroes[1] && World.party(w).find((c) => c.id === heroes[1])) {
      w.settings.lead = heroes[1];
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

test('ui: a prone hero\'s turn opens on Stand up, which stays a button of its own; wounds are one short chip', async () => {
  Rand.seed(9);
  Game.newGame(World.presetParty());
  const w = Game.world;
  w.settings.command = 'party';
  for (const c of World.party(w)) { c.control = 'manual'; c.orders = { ask: 'never' }; B.Character.addWound(c, { place: 'arms', sev: 2 }); }
  let seen = false;
  await fight((ww) => { for (const c of World.party(ww)) c.status.prone = true; UI.Views.battleParts.bui(Game.ui.bs.app).cmd = null; }, (app, enc, id, c, ui) => {
    if (!c.status.prone) { find('.cmd-foot .end').click(); return; }
    assert.equal(Game.ui.bs.sync.entry.type, 'standUp', 'Stand up chosen');
    assert.match(find('.cmd-go .primary').textContent, /Stand up/);
    const chip = find('.cmd-head .wound-chip');
    assert.ok(chip && /^Wounds \d+\/\d+$/.test(chip.textContent), 'the wound chip is short');
    assert.ok(find('.cmd-head .prone-chip'), 'prone marked');
    all('.cmd-bar .cmd-tab')[0].click();
    Game.render();
    assert.ok(find('.stand-up'), 'Stand up stays on offer under another button');
    seen = true;
    return 'stop';
  }, 3000);
  assert.ok(seen);
});
