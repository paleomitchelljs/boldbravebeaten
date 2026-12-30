// The action grid (fixed buttons, 1-8; a tap does it) and who the player runs: one hero, the others in real time, or, in
// turn mode, every hero (the user, 2026-12-14/30).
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

test('modes: single, the player runs one hero (the first, or the one chosen) and the AI the rest; turn, every hero', () => {
  const chars = { a: { id: 'a', side: 'party', control: 'manual', status: {} }, b: { id: 'b', side: 'party', control: 'manual', status: {} }, c: { id: 'c', side: 'party', control: 'manual', status: {} }, pet: { id: 'pet', side: 'party', control: 'auto', status: {} }, f: { id: 'f', side: 'enemy', control: 'auto', status: {} } };
  for (const c of Object.values(chars)) Object.assign(c, { stamina: 10, wounds: [] });
  const t = { characters: chars, order: ['a', 'b', 'c', 'pet', 'f'], settings: {} };
  assert.equal(Battle.turnMode(t), false, 'single by default');
  assert.deepEqual(Battle.manual(t), ['a'], 'default: the first hero');
  assert.equal(Battle.aiRuns(t, chars.a), false);
  assert.equal(Battle.aiRuns(t, chars.b), true);
  assert.equal(Battle.aiRuns(t, chars.pet), false, 'companions are control: auto, not the mode\'s');
  assert.equal(Battle.aiRuns(t, chars.f), false, 'foes are not the rule\'s');
  Battle.runOnly(t, 'b');
  assert.equal(Battle.lead(t), 'b');
  assert.equal(Battle.aiRuns(t, chars.c), true);
  Battle.setMode(t, 'turn');
  assert.deepEqual(Battle.manual(t), ['a', 'b', 'c'], 'turn mode: every hero');
  assert.ok(['a', 'b', 'c'].every((id) => !Battle.aiRuns(t, chars[id])));
  Battle.setMode(t, 'single');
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

test('ui: the action bar: ten slots from the kit, Classic is the old eight, a tap of a blow slot does it', async () => {
  Rand.seed(5);
  Game.newGame(World.presetParty());
  for (const c of World.party(Game.world)) { c.control = 'manual'; c.orders = { ask: 'never' }; }
  let pressed = false, classic = false;
  await fight(null, (app, enc, id, c, ui) => {
    // Classic (today's bar): the same 8 buttons in the same order, then 2 empty slots.
    c.bar = B.ActionBar.preset(c, 'classic');
    ui.more = { [id]: true };   // the hero's own slots, under More
    Game.render();
    let slots = all('.ab-bar .ab-slot');
    assert.equal(slots.length, 10, 'ten slots');
    assert.deepEqual(slots.slice(0, 8).map((b) => b.getAttribute('aria-label')), ['Thrust', 'Swing', 'Shoot', 'Cast', 'Maneuver', 'Gear', 'Other', 'Move']);
    assert.ok(slots.slice(8).every((b) => /empty/.test(b.className)));
    classic = true;
    assert.ok(!find('.cmd-body select') && !find('.cmd-go') && !find('.odds'), 'no dropdown, no Do-it, no odds');
    assert.ok(all('.cmd-weapons .wpn-chip').length >= 1, 'the weapons at the top');
    // The default: built from the kit, symbols, every action still in reach through the lists and Move.
    c.bar = null;
    Game.render();
    slots = all('.ab-bar .ab-slot');
    assert.equal(slots.length, 10);
    assert.ok(slots.every((b) => b.querySelector('svg') || /empty/.test(b.className)), 'a symbol on every set slot');
    for (const r of B.ActionBar.ESSENTIAL) assert.ok(B.ActionBar.barOf(c).includes(r), r);
    const model = Game.ui.bs.sync.model;
    const k = B.ActionBar.barOf(c).findIndex((r) => /^motion:/.test(r || '') && (() => { const m = r.slice(7), ws = (m === 'swing' ? model.by.swing : model.martial).filter((e) => !e.option.unarmed && (e.option.motion === m || (m === 'swing' && e.option.motion === 'twoHanded')) && (e.option.mode || 'normal') === 'normal' && (!ui.cmd.weapon || !e.weapon || e.weapon.id === ui.cmd.weapon)); return ws.length === 1 && ws[0].affordable; })());
    if (k < 0) { find('.cmd-foot .end').click(); return; }
    const before = enc.decls.length + (ui.lastDecl ? Object.keys(ui.lastDecl).length : 0);
    slots[k].click();
    pressed = (ui.busy || enc.decls.length + (ui.lastDecl ? Object.keys(ui.lastDecl).length : 0) > before || Combat.currentActor(enc) !== id);
    return 'stop';
  }, 3000);
  assert.ok(classic, 'the bar was drawn');
  assert.ok(pressed, 'one press took the action');
});

test('ui: the action bar: a right-click opens the palette, a symbol sets the slot, Words shows names', async () => {
  Rand.seed(6);
  Game.newGame(World.presetParty());
  for (const c of World.party(Game.world)) { c.control = 'manual'; c.orders = { ask: 'never' }; }
  let done = false;
  await fight(null, (app, enc, id, c, ui) => {
    c.bar = B.ActionBar.preset(c, 'empty');
    ui.more = { [id]: true };
    Game.render();
    all('.ab-bar .ab-slot')[3].dispatch('contextmenu');
    Game.render();
    const pal = all('.ab-pal');
    assert.ok(pal.length > 20, 'the palette');
    pal.find((b) => b.getAttribute('aria-label') === 'Shove').click();
    assert.equal(B.ActionBar.barOf(c)[3], 'action:shove');
    assert.ok(find('.ab-bar'), 'back to the bar');
    app.state.settings.barLabels = true;
    Game.render();
    assert.ok(find('.ab-row.labels'));
    app.state.settings.barLabels = false;
    done = true;
    return 'stop';
  }, 3000);
  assert.ok(done);
});

test('ui: single mode: the player is asked only for their hero, no banner; the AI acts for the others; Q\'s switch works', async () => {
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
    assert.equal(find('.turn-banner'), null, 'no name card');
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

test('ui: single mode: while the others act the pane keeps the player\'s hero, its buttons dead; a menu stops the clock', async () => {
  Rand.seed(7);
  Game.newGame(World.presetParty());
  const w = Game.world;
  for (const c of World.party(w)) { c.control = 'manual'; c.orders = { ask: 'never' }; }
  const lead = w.chars[Battle.lead(w)].name, wait = (n) => new Promise((r) => setTimeout(r, n));
  let turns = 0, checked = null;
  await fight(null, (app, enc) => {
    find('.cmd-foot .end').click();
    if (++turns < 2) return;
    checked = enc;
    return 'stop';
  }, 4000);
  assert.ok(checked);
  // From here at its real pace.
  let pane = null;
  for (let i = 0; i < 200 && !pane; i++) { await wait(5); pane = find('.cmd.held'); }
  assert.ok(pane, 'the pane is held');
  assert.match(pane.textContent, new RegExp(lead));
  assert.ok(pane.querySelectorAll('.cmd-body button').length && pane.querySelectorAll('.cmd-body button').every((b) => b.disabled));
  Game.openOverlay('menu');
  await wait(500);   // an action already begun may end
  const at = checked.decls.length, tick = checked.now;
  await wait(900);
  assert.deepEqual([checked.decls.length, checked.now], [at, tick], 'nothing moves behind the menu');
  Game.closeOverlay();
  await wait(1200);
  assert.ok(checked.now > tick || !w.battle || Combat.currentActor(checked) === Battle.lead(w), 'the fight goes on');
  Game.go('title');
});

test('ui: turn mode, from the menu: the player is asked for every hero, with a name card a turn', async () => {
  Rand.seed(7);
  Game.newGame(World.presetParty());
  const w = Game.world;
  for (const c of World.party(w)) { c.control = 'manual'; c.orders = { ask: 'never' }; }
  Game.openOverlay('menu');
  const btn = (text) => fake.doc.getElementById('modal-root').querySelectorAll('.mode-btn').find((b) => b.textContent === text);
  assert.equal(btn('Single character').getAttribute('aria-pressed'), 'true');
  btn('Turn mode').click();
  assert.equal(btn('Turn mode').getAttribute('aria-pressed'), 'true');
  Game.closeOverlay();
  const asked = new Set();
  let banner = false;
  await fight(null, (app, enc, id) => { asked.add(id); banner = banner || !!find('.turn-banner'); if (asked.size >= 4) return 'stop'; find('.cmd-foot .end').click(); }, 4000);
  assert.equal(asked.size, World.party(w).length, 'every hero');
  assert.ok(banner);
});

test('ui: a prone hero has Stand up at the pane\'s top; wounds are one short chip', async () => {
  Rand.seed(9);
  Game.newGame(World.presetParty());
  const w = Game.world;
  w.settings.mode = 'turn';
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

test('ui: the sheet\'s Bar tab: pick a slot, then a symbol; presets; words', () => {
  Rand.seed(7);
  Game.newGame(World.presetParty());
  const c = World.party(Game.world)[3];
  const o = { id: c.id, tab: 'bar' };
  Game.openOverlay('sheet', o);
  const root = () => fake.doc.getElementById('modal-root');
  assert.equal(root().querySelectorAll('.ab-sheet-bar .ab-slot').length, 10);
  root().querySelectorAll('.ab-sheet-bar .ab-slot')[4].click();
  root().querySelectorAll('.ab-pal').find((b) => b.getAttribute('aria-label') === 'Rally').click();
  assert.equal(B.ActionBar.barOf(c)[4], 'action:rally');
  root().querySelectorAll('.ab-presets button').find((b) => b.textContent === 'Classic').click();
  assert.deepEqual(B.ActionBar.barOf(c).slice(0, 8), B.ActionBar.CLASSIC);
  assert.ok(root().querySelectorAll('.ab-pal').some((b) => /^Heal|Drain/.test(b.getAttribute('aria-label'))), 'a caster\'s spells in the palette');
  Game.closeOverlay();
});
