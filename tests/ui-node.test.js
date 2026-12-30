// Renders every game screen in a fake DOM and fails on any exception. Not a visual check.
const test = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./fakedom.js');
fake.install();
const B = require('./legacy.js');
for (const f of ['ui/dom', 'ui/dice', 'ui/views/roster', 'ui/views/battle', 'ui/game/art', 'ui/game/icons', 'ui/game/sprites', 'ui/game/tilemap', 'ui/game/mapview', 'ui/game/bits', 'ui/game/feattree', 'ui/game/game', 'ui/game/overlays', 'ui/game/charsheet',
  'ui/game/screens/title', 'ui/game/screens/create', 'ui/game/screens/town', 'ui/game/screens/explore', 'ui/game/screens/parley', 'ui/game/screens/battle']) require('../src/' + f + '.js');
const { UI, World, Explore, Rand, Content } = B;
const G = B;
const Game = UI.Game;
const app = () => fake.doc.getElementById('app');
const find = (sel) => app().querySelector(sel);
const text = () => app().textContent;

function check(label) {
  assert.equal(Game.error, null, `${label}: ${Game.error && Game.error.stack}`);
}
function show(screen, label) {
  Game.error = null;
  Game.screen = screen;
  Game.render();
  check(label || screen);
}
const overlay = (type, data) => { Game.error = null; Game.openOverlay(type, data); check('overlay ' + type); return fake.doc.getElementById('modal-root'); };

test('ui: title, the heroes\' portraits, editing the chosen, and a new game', () => {
  Rand.seed(5);
  show('title');
  assert.match(text(), /New Game/);
  assert.match(text(), /Load/);
  Game.ui = { titleMode: 'load' };
  show('title', 'title: load');
  assert.match(text(), /Load a file/);
  // New Game: every hero who can start, as a portrait card.
  Game.draft = null;
  show('heroes');
  const all = World.heroes();
  assert.equal(all.length, 11, 'the four presets and the seven recruits');
  for (const hero of all) assert.match(text(), new RegExp(hero.name));
  // Pick seven: the seventh is refused (a party is 1 to 6).
  const card = (id) => fake.doc.querySelector(`[data-hero=${id}]`);
  for (const id of ['beren', 'kalavar', 'cyrus', 'spawnee', 'lorc', 'jabiku', 'jadier']) { card(id).click(); }
  assert.deepEqual(Game.draft.picked, ['beren', 'kalavar', 'cyrus', 'spawnee', 'lorc', 'jabiku']);
  for (const id of ['cyrus', 'lorc', 'jabiku']) card(id).click();
  assert.deepEqual(Game.draft.picked, ['beren', 'kalavar', 'spawnee'], 'a second click takes one out');
  card('jadier').click();
  check('heroes picked');
  // Edit Characters: every tab renders; a feat removed, a weapon changed, a name changed.
  const edit = [...fake.doc.querySelectorAll('button')].find((b) => /Edit Characters/.test(b.textContent));
  edit.click();
  assert.equal(Game.screen, 'create');
  const d = Game.draft;
  assert.deepEqual(d.members.map((m) => m.name), ['Beren', 'Kalavar', 'Spawnee', 'Jadier']);
  for (let i = 0; i < 4; i++) { d.slot = i; show('create', 'edit slot ' + i); }
  assert.match(text(), /Gear/);
  d.slot = 2; show('create', 'spawnee');
  assert.match(text(), /Spells known/, 'a caster chooses spells');
  d.slot = 0;
  d.members[0].feats.pop();
  d.members[0].weaponItems = [{ weapon: 'warhammer', material: 'iron' }, { weapon: 'dagger' }];
  d.members[0].shieldItem = null;
  d.members[0].name = 'Beren the Bold';
  show('create', 'edited');
  assert.match(text(), /2\/3/, 'a feat left to spend (level 1: three)');
  // Back to the heroes keeps the picks; on to the editor again keeps the edits.
  Game.go('heroes');
  assert.deepEqual(Game.draft.picked, ['beren', 'kalavar', 'spawnee', 'jadier']);
  [...fake.doc.querySelectorAll('button')].find((b) => /Edit Characters/.test(b.textContent)).click();
  assert.equal(Game.draft.members[0].name, 'Beren the Bold');
  // Begin: the party is the four, as edited; those not picked wait in the village, those picked do not.
  [...fake.doc.querySelectorAll('button')].find((b) => /^Begin in/.test(b.textContent)).click();
  assert.equal(Game.screen, 'explore');
  assert.equal(Game.world.home, 'isdi', 'Isdi is the default start');
  assert.equal(Game.world.place, Content.world.places.isdi.at.place);
  const party = World.party(Game.world);
  assert.deepEqual(party.map((c) => c.name), ['Beren the Bold', 'Kalavar', 'Spawnee', 'Jadier']);
  assert.equal(B.Character.wieldedWeapon(party[0]).type, 'warhammer');
  assert.deepEqual(World.recruits(Game.world, 'bz_8_8').map((r) => r.id).sort(), ['cyrus', 'ishicktisha', 'kalazar', 'kreshina', 'lorc'], 'the pool waits in Isdi; the others at home');
  check('explore after new game');
  Explore.leave(Game.world, 'karvar');
  // Begin, with the default four.
  Game.draft = null;
  Game.go('heroes');
  for (const id of ['beren', 'lorc', 'cyrus', 'jabiku']) card(id).click();
  // The start cities: names on a map, no other words (the user, 2026-12-26); each stands at its own spot on it.
  const map = fake.doc.querySelector('.start-map'), cities = [...map.querySelectorAll('[data-start]')];
  assert.deepEqual(cities.map((b) => b.textContent), Content.world.start.starts.map((s) => s.name));
  assert.equal(map.textContent, cities.map((b) => b.textContent).join(''));
  const spots = cities.map((b) => [parseFloat(b.style.left), parseFloat(b.style.top)]);
  assert.ok(spots.flat().every((v) => v > 0 && v < 100), 'on the map: ' + JSON.stringify(spots));
  assert.equal(new Set(spots.map(String)).size, cities.length);
  fake.doc.querySelector('[data-start="iitanii"]').click();
  [...fake.doc.querySelectorAll('button')].find((b) => /^Begin$/.test(b.textContent)).click();
  assert.deepEqual(World.party(Game.world).map((c) => c.name), ['Beren', 'Lorc', 'Cyrus', 'Jabiku']);
  assert.equal(Game.world.home, 'iitanii', 'the picked start city is home');
  assert.equal(Game.world.place, Content.world.places.iitanii.at.place);
  Explore.leave(Game.world, 'karvar');
  Game.go('town');   // stops the explore view's drawing
});

test('ui: every location of a town on the overworld, shop tab, healer and trainer', () => {
  const places = Content.world.places, town = 'karvar';
  for (const loc of places.karvar.locations) {
    Game.ui = { loc: loc.id, town };
    show('town', 'location ' + loc.id);
    for (const s of loc.services || []) {
      if (s.kind === 'shop') for (const tab of ['buy', 'sell', 'repair']) { Game.ui['shop_' + s.id] = tab; show('town', `${s.id} ${tab}`); }
    }
  }
  Game.world.gold = 5000;
  Game.world.pack.gear.push(B.Items.makeWeapon('longsword', 'fine'), B.Items.makeArmor('mail', 'full', 'standard'));
  World.addGood(Game.world, 'tome_ember');
  Game.ui = { loc: 'forge', town, shop_forge: 'sell' }; show('town', 'sell with goods');
  Game.ui = { loc: 'forge', town, shop_forge: 'repair' };
  World.party(Game.world)[0].armor.durability = 1;
  show('town', 'repair with damage');
  Game.ui = { loc: 'yard', town, trainerTree: 'conditioning' }; World.party(Game.world)[0].level = 3;
  show('town', 'trainer');
  Game.debug = true; show('town', 'trainer in debug'); Game.debug = false;
  Game.ui = { loc: 'lantern_house', town };
  World.party(Game.world)[1].status.dead = true;
  show('town', 'healer with the dead');
  World.party(Game.world)[1].status.dead = false;
});

test('ui: talking to everyone in town', () => {
  const w = Game.world;
  for (const id of Object.keys(Content.world.npcs)) {
    Game.talk(id, { type: 'town' });
    check('parley ' + id);
    assert.equal(Game.screen, 'parley');
    const v = B.Parley.view(w);
    // Try each move once through the rules, re-rendering after.
    w.gold = 300;
    for (const m of ['read', 'charm', 'appeal', 'bluff', 'intimidate', 'bribe']) {
      if (w.parley.ended) break;
      B.Parley.move(w, m, { tag: v.allTags[0], steps: 1 });
      Game.render(); check(`parley ${id} ${m}`);
    }
    for (const t of Content.world.npcs[id].topics || []) { if (!w.parley.ended) B.Parley.ask(w, t.id); }
    Game.render(); check('parley after asks ' + id);
    Game.endParley();
    check('after parley ' + id);
  }
});

test('ui: every overlay, and every slot picker on the sheet', () => {
  const w = Game.world;
  Game.go('town');
  const c = World.party(w)[0];
  for (const tab of ['stats', 'feats', 'skills', 'notes']) overlay('sheet', { id: c.id, tab });
  for (const slot of ['main', 'off', 'side', 'shield', 'body', 'ring', 'charm']) overlay('sheet', { id: c.id, pick: slot });
  World.addGood(w, 'sash_quick'); World.addGood(w, 'ring_iron');
  overlay('sheet', { id: c.id, pick: 'charm' });
  overlay('pack'); overlay('map', {});
  for (const tab of ['quests', 'known', 'log']) overlay('journal', { tab });
  World.startQuest(w, 'rats_in_cellars'); World.startQuest(w, 'lost_shipment'); World.startQuest(w, 'crates_for_corvin');
  overlay('journal', { tab: 'quests' });
  overlay('factions');
  // Standing tells only of factions met (ISSUES: no unearned info dumps, the user, 2026-12-26).
  const F = B.Factions, D = F.defs(), was = [Game.world.standing, Game.world.factionsMet];
  const panels = () => [...fake.doc.querySelectorAll('.faction')].map((p) => [p.querySelector('b').textContent, p.querySelector('b').getAttribute('title') || '']);
  Game.world.standing = {}; Game.world.factionsMet = {};
  Game.openOverlay('factions');
  assert.deepEqual(panels(), [], 'nobody met: nobody listed');
  F.change(Game.world, 'town_watch', 20);
  Game.openOverlay('factions');
  const shown = Object.fromEntries(panels());
  assert.ok(shown[D.town_watch.name].includes(D.town_watch.blurb), 'met: described');
  assert.equal(shown[D.cutthroats.name], '', 'heard of: a name only');
  assert.ok(!(D.kobolds.name in shown), 'not met: not listed');
  [Game.world.standing, Game.world.factionsMet] = was;
  overlay('menu'); Game.debug = true; overlay('menu'); Game.debug = false;
  overlay('text', { title: 't', text: 'a\nb' }); overlay('loot', { title: 'x', lines: ['a'] });
  overlay('recruit', { id: 'kalavar' }); overlay('recruit', { id: 'nobody' });
  Game.closeOverlay();
});

// The first square of each letter and every door, person, stair or chest (not plain props); plain floor on a grid, one
// facing each (F-EQ1: every floor square of the EQ-sized maps took most of ~38 min): every 3rd square of the hand-made
// maps, every 7th of the open world's (64 x 64; both edges and every residue of the 8-square chunks).
test('ui: exploring: every square of every map renders from every direction', () => {
  const w = Game.world;
  for (const id of Object.keys(Content.world.places).filter((k) => Content.world.places[k].map)) {
    const P = Content.world.places[id], step = P.world ? 7 : 3, lg = P.legend || {};
    Game.travel({ to: id, arrive: '<' });
    check('enter ' + id);
    const g = Explore.grid(id);
    // Reveal everything, then stand on each square, facing each way.
    const ms = World.mapState(w, id);
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) ms.seen[x + ',' + y] = 1;
    let n = 0;
    const met = new Set();
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      const ch = g.rows[y][x];
      if (ch === '#' || ch === ' ') continue;
      // Any letter the first time; a legend square that is more than a prop (doors, people, stairs, chests) always.
      const d = lg[ch], first = !met.has(ch), thing = first || (d && !d.scatter && !d.edge && d.kind !== 'prop');
      met.add(ch);
      if (!thing && (y % step || x % step)) continue;
      if (Explore.cell(w, x, y).solid) continue;
      // Every facing on the hand-made maps' things; one elsewhere (the open world's are drawn by the same code).
      for (let f = 0; f < 4; f++) {
        if ((!thing || P.world) && f !== (x + y) % 4) continue;
        const d = f;
        w.explore.x = x; w.explore.y = y; w.explore.dir = d; Game.ui.prompt = null; if (++n % 3 === 0) Game.render(); else if (Game.ui.mv) Game.ui.mv.draw(n * 50);
      }
    }
    check('walked ' + id);
    Game.world.explore.x = 1; Game.world.explore.y = 1;
  }
});

test('ui: prompts: doors, locks, chests, people, stairs, traps and sleepers', () => {
  const w = Game.world;
  Game.travel({ to: 'undercroft_1', arrive: '<' });
  const stand = (x, y, dir) => { w.explore.x = x; w.explore.y = y; w.explore.dir = dir; };
  // Stairs prompt.
  stand(2, 1, 3); Game.ui = {};
  const ev = Explore.move(w, 0).events; assert.ok(ev.some((e) => e.type === 'stairs'));
  Game.ui = { prompt: { type: 'stairs', def: ev.find((e) => e.type === 'stairs').def } }; show('explore', 'stairs prompt');
  // Locked door prompt, chest prompt, npc prompt.
  stand(18, 11, 2); Game.ui = { prompt: { type: 'face' } }; show('explore', 'locked prompt');
  stand(20, 7, 1); Game.ui = { prompt: { type: 'face' } }; show('explore', 'chest prompt');
  stand(10, 10, 2); Game.ui = { prompt: { type: 'face' } }; show('explore', 'cell door prompt');
  // Encounter prompts, aware and unaware.
  const def = Content.world.places.undercroft_1.legend.r;
  Game.ui = { prompt: { type: 'encounter', x: 9, y: 2, def, aware: true } }; show('explore', 'aware prompt');
  Game.ui = { prompt: { type: 'encounter', x: 9, y: 2, def, aware: false } }; show('explore', 'unaware prompt');
  // Sneaking toggles, search, camp (async), map.
  Game.ui = {}; w.explore.sneak = true; show('explore', 'sneaking');
  Explore.search(w); show('explore', 'after search');
  // Training at camp: the camp's text overlay offers it, and the overlay draws the trainer.
  World.party(w)[0].level += 1;
  Game.openOverlay('text', { title: 'You make camp', text: 'Rest.', actions: [{ label: 'Train', onclick: () => {} }] });
  Game.openOverlay('train'); check('train at camp');
  assert.match(fake.doc.getElementById('modal-root').textContent, /Training at camp/);
  Game.closeOverlay();
});

test('ui: the sewers: drawn from their tileset at 4x, a drop prompt, and a fight in the channel that others join', () => {
  const w = Game.world;
  Game.travel({ to: 'temple_sewer', arrive: 'G' });
  check('enter the sewers');
  assert.equal(Game.ui.mv.S, 4, '64-px tiles: the map is drawn at 4x');
  const ms = World.mapState(w, 'temple_sewer');
  for (let y = 0; y < 64; y++) for (let x = 0; x < 76; x++) ms.seen[x + ',' + y] = 1;
  for (const [x, y] of [[16, 21], [29, 33], [49, 53], [58, 30]]) { w.explore.x = x; w.explore.y = y; Game.ui.mv.draw(x * 100 + y); }
  check('walked the sewers');
  // A drop prompt (the maze's false door is one way).
  Game.ui = { prompt: { type: 'stairs', def: { kind: 'drop', to: 'temple_sewer', at: 'L', label: 'A well' } } };
  show('explore', 'drop prompt');
  assert.match(text(), /no climbing back up/);
  // A fight with the alligators in the channel: a group close by comes too, and the battle screen draws the sewer.
  w.explore.x = 49; w.explore.y = 50;
  const def = Content.world.places.temple_sewer.legend.b;
  Game.startBattle(Explore.encounterSpec(w, def), { ctx: { x: 48, y: 47 } });
  check('temple battle');
  assert.equal(w.battle.joined.length, 1, 'the group close by joins');
  assert.equal(Game.ui.mv.S, 4);
  Game.ui.mv.draw(1);
  check('temple battle drawn');
  w.battle = null;
  Explore.leave(w, 'karvar');
  Game.go('town');
});

test('ui: a fight on a dark map shows only what the party has seen, and reveals as the party moves', () => {
  const w = Game.world;
  Game.travel({ to: 'ember_warrens', arrive: 'Y' });
  const ms = World.mapState(w, 'ember_warrens');
  // Earlier tests have marked every map seen: start this one from what the party sees where it stands.
  for (const k of Object.keys(ms.seen)) delete ms.seen[k];
  Explore.markSeen(w);
  Game.startBattle({ name: 'Fog', foes: [{ monster: 'rat', n: 2 }] }, { ctx: { x: w.explore.x, y: w.explore.y } });
  check('fog battle');
  const bs = Game.ui.bs, enc = bs.enc, A = bs.arena, chars = bs.chars;
  assert.ok(A, 'fought on the map');
  // A foe put far off in a square no one has seen: not drawn, not shown.
  const foe = enc.ids.find((id) => chars[id].side !== 'party');
  let dark = null;
  for (let y = 0; y < A.h && !dark; y++) for (let x = 0; x < A.w && !dark; x++) {
    if (!ms.seen[(x + A.ox) + ',' + (y + A.oy)] && !Explore.peek(w, x + A.ox, y + A.oy).solid && !Object.values(enc.pos).some((p) => p.x === x && p.y === y)) dark = { x, y };
  }
  assert.ok(dark, 'some open square is still unseen');
  enc.pos[foe] = dark;
  let sc = UI.BattleScene(Game);
  assert.equal(sc.seen(dark.x + A.ox, dark.y + A.oy), false);
  assert.ok(!sc.actors.some((a) => a.id === foe), 'the foe in the dark is not drawn');
  // A party fighter steps up beside it: the square is seen, the foe drawn.
  const me = enc.ids.find((id) => chars[id].side === 'party');
  const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: dark.x + dx, y: dark.y + dy })).find((p) => !Explore.peek(w, p.x + A.ox, p.y + A.oy).solid);
  enc.pos[me] = near;
  sc = UI.BattleScene(Game);
  assert.ok(sc.seen(dark.x + A.ox, dark.y + A.oy), 'seen once a fighter stands beside it');
  assert.ok(sc.actors.some((a) => a.id === foe));
  w.battle = null;
  Explore.leave(w, 'karvar');
  Game.go('town');
});

test('ui: a battle plays through the real battle screen with the AI on both sides', async () => {
  const w = Game.world;
  Explore.leave(w, 'karvar');
  Game.go('town');
  for (const c of World.party(w)) { c.control = 'auto'; }
  const realTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (f) => realTimeout(f, 0); // the screen paces itself with timers; hurry it
  try {
    Game.startBattle({ name: 'Smoke test', foes: [{ monster: 'rat', n: 2 }] });
    check('battle start');
    for (let i = 0; i < 4000 && Game.screen === 'battle' && !Game.ui.result; i++) {
      await new Promise((r) => realTimeout(r, 0));
      if (Game.error) break;
    }
    check('battle');
    assert.ok(Game.ui.result, 'the battle ended and was settled');
    assert.match(text(), /Victory|Defeat|No one stands/);
    assert.ok(find('.cost-panel'), 'the result card carries the account of what the fight cost');
    assert.ok(find('.cost-panel').querySelectorAll('.cost-row').length >= 1, 'a row a hero');
    Game.afterBattle();
    check('after battle');
  } finally { globalThis.setTimeout = realTimeout; }
});

test('ui: a player-run party is asked to react when a foe attacks, on the map, and the fight goes on', async () => {
  const w = Game.world;
  // Orders to be asked every time (the default asks only for a blow that could drop the hero: the next test).
  for (const c of World.party(w)) { c.orders = { ask: 'every' }; c.control = 'manual'; c.status = G.Character.freshStatus(); c.stamina = G.Character.maxStamina(c); c.wounds = []; }
  w.settings.manual = World.party(w).map((c) => c.id);   // the player runs every hero
  const realTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (f) => realTimeout(f, 0);
  let asked = 0, turns = 0;
  try {
    // Foes that can hurt plate: wolves and level-1 bandits won't spend blows on Beren's, and hold off while he screens
    // the rest, so a party that only ends its turns would never be attacked.
    Game.startBattle({ name: 'Reactions', foes: [{ monster: 'koboldBand' }] });
    check('reaction battle start');
    for (let i = 0; i < 6000 && Game.screen === 'battle' && !Game.ui.result; i++) {
      await new Promise((r) => realTimeout(r, 0));
      if (Game.error) break;
      if (Game.ui.reacting) {
        asked++;
        Game.render();
        assert.ok(find('.popcard.react'), 'the reaction card is on the map');
        // Take the first defence on offer half the time, otherwise take the blow.
        const pick = asked % 2 ? find('.popcard.react button.act') : find('.popcard.react button.act.none');
        pick.click();
        continue;
      }
      const end = find('.cmd-foot .end');
      if (end && w.battle && w.battle.enc.phase === 'act') { turns++; end.click(); }
    }
    check('reaction battle');
    assert.ok(asked > 0, 'at least one reaction was asked of the party');
    assert.ok(turns > 0, 'the party acted (waited)');
  } finally { globalThis.setTimeout = realTimeout; }
});

test('ui: no aim to pick: a strike at someone in mixed armor goes where the AI would aim it', async () => {
  const w = Game.world;
  for (const c of World.party(w)) { c.control = 'manual'; c.status = G.Character.freshStatus(); c.stamina = G.Character.maxStamina(c); c.wounds = []; }
  w.settings.manual = World.party(w).map((c) => c.id);   // the player runs every hero
  const realTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (f) => realTimeout(f, 0);
  try {
    Game.startBattle({ name: 'Aim', foes: [{ template: 'bandit', level: 1, n: 1 }] });
    const enc = w.battle.enc, chars = G.Battle.table(w).characters;
    for (const id of enc.ids) if (chars[id].side !== 'party') { chars[id].armor = G.Items.makeArmor('plate', null, 'average', { covers: ['torso'] }); chars[id].pieces = []; }
    let struck = null, sent = null;
    for (let i = 0; i < 3000 && Game.screen === 'battle' && !Game.ui.result && !struck; i++) {
      await new Promise((r) => realTimeout(r, 0));
      if (Game.error) break;
      // The strike is not awaited: a reaction it draws is answered here.
      if (Game.ui.reacting) { find('.popcard.react button.act.none').click(); continue; }
      if (sent) { const d = UI.Views.battleParts.bui(Game.ui.bs.app).lastDecl; if (d && d[sent.cur]) struck = { want: sent.want, got: d[sent.cur].location }; continue; }
      const cur = enc.phase === 'act' && G.Combat.currentActor(enc);
      if (!cur || chars[cur].side !== 'party') continue;
      const foe = enc.ids.find((id) => chars[id].side !== 'party' && G.Character.isActive(chars[id]));
      if (!foe) break;
      enc.pos[foe] = { x: enc.pos[cur].x + 1, y: enc.pos[cur].y };
      const app = Game.ui.bs.app, bu = UI.Views.battleParts.bui(app);
      bu.cmd = null;
      Game.render();
      const e = Game.ui.bs.sync.entry;
      if (!e || e.kind !== 'strike' || e.option.unarmed || !e.affordable) { const end = find('.cmd-foot .end'); if (end) end.click(); continue; }
      bu.cmd.target = foe;
      Game.render();
      assert.ok(!find('#cmd-location') && !find('.aim-toggle'), 'no aim control in the pane');
      const want = UI.Views.battleParts.autoAim(enc, chars, cur, e, foe);
      assert.ok(want, 'mixed armor: there is a best place');
      if (bu.lastDecl) delete bu.lastDecl[cur];
      sent = { cur, want };
      UI.Views.battleParts.declareEntry(app, enc, cur, e, bu.cmd);
    }
    check('aim battle');
    assert.ok(struck, 'a hero struck');
    assert.equal(struck.got, struck.want, 'at the AI\'s place');
  } finally { globalThis.setTimeout = realTimeout; }
});

test('ui: the result of a flight, and the game-over screen', () => {
  const w = Game.world;
  Game.screen = 'gameover'; Game.render(); check('gameover');
  Game.ui.result = { result: 'fled', lines: ['x'], loot: [] }; show('battle', 'fled');
  for (const c of World.party(w)) c.status.dead = true;
  show('gameover', 'gameover all dead');
});

// ---- Bench and GM table ----------------------------------------------------------------------------------
test('ui: the bench renders each tab, checks an edit, and runs a small simulation', async () => {
  require('../src/ui/store.js');
  require('../src/ui/bench/bench.js');
  const bench = UI.Bench;
  const get = () => fake.doc.getElementById('app');
  bench.render();
  for (const t of ['content', 'sim', 'tools']) { bench.bench.tab = t; bench.render(); assert.ok(get().textContent.length > 50, t); }
  // A broken edit is refused and leaves the content alone.
  bench.bench.tab = 'content'; bench.bench.file = 'factions.yaml'; bench.render();
  const before = JSON.stringify(Content.world.factions);
  get().querySelector('#bench-text').value = 'a: [unclosed';
  bench.bench.draft['factions.yaml'] = 'a: [unclosed';
  const res = Content.installAll({ 'factions.yaml': 'a: [unclosed' });
  assert.equal(res.ok, false);
  assert.equal(JSON.stringify(Content.world.factions), before);
  // A small sim.
  bench.bench.tab = 'sim'; bench.simCfg;
  bench.bench.simCfg = { foe: 'm:rat', level: 1, n: 3, armor: '', plev: 1, shield: true };
  bench.render();
  const realTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (f) => realTimeout(f, 0);
  try {
    const btn = (function find(n) { if (n.localName === 'button' && /Run/.test(n.textContent)) return n; for (const c of n.childNodes) { const r = c.localName && find(c); if (r) return r; } return null; })(get());
    btn.click();
    for (let i = 0; i < 200 && bench.bench.sim.running !== false; i++) await new Promise((r) => realTimeout(r, 5));
    for (let i = 0; i < 400 && !bench.bench.sim.rows.length; i++) await new Promise((r) => realTimeout(r, 5));
  } finally { globalThis.setTimeout = realTimeout; }
  assert.equal(bench.bench.sim.rows.length, 1);
  assert.equal(bench.bench.sim.rows[0].r.n, 3);
});

test('ui: the GM table renders every tab', () => {
  const tabs = fake.doc.createElement('nav'); tabs.setAttribute('id', 'tabs'); fake.doc.body.appendChild(tabs);
  for (const f of ['ui/views/sheet', 'ui/views/enemies', 'ui/views/lore', 'ui/views/rules', 'ui/app']) require('../src/' + f + '.js');
  const gm = UI.app;
  for (const t of ['roster', 'sheet', 'enemies', 'battle', 'lore', 'rules']) {
    gm.state.tab = t;
    gm.render();
    assert.ok(!/Something broke/.test(fake.doc.getElementById('app').textContent), `GM tab ${t} broke: ${fake.doc.getElementById('app').textContent.slice(0, 400)}`);
  }
  const enc = B.Combat.createEncounter('t', Object.keys(gm.state.characters).slice(0, 2), gm.state.characters, 8, 6);
  gm.state.encounter = enc; gm.state.tab = 'battle'; gm.render();
  assert.ok(!/Something broke/.test(fake.doc.getElementById('app').textContent));
});

test('tilemap: 47-case floor shading; walls are a cap row over a face row, lit only on top; floor runs through doorways', () => {
  const TM = UI.Tilemap;
  const B = TM.bits;
  const seen = new Set();
  for (let m = 0; m < 256; m++) seen.add(TM.canon(m));
  assert.equal(seen.size, 47, 'a corner counts only when both its sides are open');
  assert.equal(TM.canon(B.NE), B.NE);
  assert.equal(TM.canon(B.NE | B.N), B.N);
  const grid = (rows) => ({ w: rows[0].length, h: rows.length, seen: null,
    cell: (x, y) => { const ch = rows[y][x]; return ch === '#' ? { kind: 'wall', ch } : ch === '+' ? { kind: 'door', ch } : { kind: 'floor', ch }; } });
  const at = (list, t, x, y) => list.find((c) => c.t === t && c.x === x && c.y === y);

  // A thick wall over a room: face on the wall square touching the floor, cap on the square above it.
  let p = TM.plan(grid(['#####', '#####', '#####', '#...#', '#...#', '#####']), 0, 0, 4, 5);
  assert.ok(at(p.low, 'face', 2, 2), 'face where the wall meets the floor');
  assert.ok(at(p.high, 'cap', 2, 1), 'cap directly above the face');
  assert.ok(!p.low.concat(p.high).some((c) => c.x >= 1 && c.x <= 3 && (c.y === 3 || c.y === 4)), 'no wall drawn over the room\'s floor');
  // A horizontal run: caps merge east and west, faces have no inner ends.
  assert.equal(at(p.high, 'cap', 2, 1).mask & (B.E | B.W), B.E | B.W);
  assert.equal(at(p.low, 'face', 2, 2).ends, 0);
  // The south wall of the room is seen from above: a cap lit along its top edge only.
  const south = at(p.high, 'cap', 2, 5);
  assert.equal(south.edge, 'light');
  for (const c of p.high) if (c.edge === 'light') assert.ok(!(c.mask & B.N), 'light only where the north is open');
  // Faces never carry a light edge, and floor under a face gets the ambient-occlusion baseboard.
  assert.ok(p.low.every((c) => c.edge == null));
  assert.ok(at(p.ground, 'floor', 2, 3).mask & B.N);

  // A thin wall with a doorway between two rooms: the floor runs through, the face and cap runs stop with ends.
  p = TM.plan(grid(['#####', '#...#', '##+##', '#...#', '#####']), 0, 0, 4, 4);
  assert.ok(at(p.ground, 'floor', 2, 2), 'floor under the door');
  assert.equal(at(p.ground, 'floor', 2, 2).mask & (B.E | B.W), 0, 'no wall shading inside the doorway');
  assert.ok(!at(p.low, 'face', 2, 2) && !at(p.high, 'cap', 2, 2), 'no wall in the doorway');
  assert.equal(at(p.low, 'face', 1, 2).ends & 2, 2, 'finished end on the wall west of the door');
  assert.equal(at(p.low, 'face', 3, 2).ends & 1, 1, 'finished end on the wall east of the door');
  assert.ok(at(p.high, 'cap', 1, 1) && at(p.high, 'cap', 3, 1), 'the thin wall\'s caps stand on the row above');
  assert.ok(!at(p.high, 'cap', 2, 1), 'and leave a gap over the doorway');
  assert.equal(at(p.high, 'cap', 1, 1).mask & B.E, 0, 'the cap ends at the doorway (side shadow, not a light)');
  assert.ok(p.decor.some((c) => c.t === 'door' && c.x === 2 && c.horizontal));

  // A vertical wall: its caps run north-south and merge; its sides are shadow, not light.
  p = TM.plan(grid(['#####', '#.#.#', '#.#.#', '#.#.#', '#...#', '#####']), 0, 0, 4, 5);
  const col = p.high.filter((c) => c.x === 2 && c.y >= 1 && c.y <= 2);
  assert.equal(col.length, 2);
  for (const c of col) { assert.equal(c.mask & (B.E | B.W), 0, 'open sides'); assert.equal(c.edge, null, 'no light on a cap with cap to the north'); }
  assert.ok(at(p.low, 'face', 2, 3), 'the wall\'s foot shows a face');
  assert.equal(at(p.low, 'face', 2, 3).ends, 3, 'finished on both sides');
});

test('feat trees: every feat of every tree has a place on the graph, and no two nodes overlap', () => {
  // At full width, and with the cards narrowed to fit a small window.
  // Side by side at full width and narrowed; stacked branch under branch (a phone).
  for (const [W, stack] of [[132, false], [92, false], [132, true], [92, true]]) for (const t of B.DATA.TREES) {
    const feats = Object.values(B.DATA.FEATS).filter((f) => f.tree === t.id);
    const L = UI.FeatTree.layout(t, feats, W, stack);
    const ps = feats.map((f) => [f.id, L.pos[f.id]]);
    for (const [id, p] of ps) assert.ok(p && p.x >= 0 && p.y >= 0 && p.x < L.width && p.y < L.height, `${t.id}.${id}`);
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i][1], b = ps[j][1];
      assert.ok(Math.abs(a.x - b.x) >= W || Math.abs(a.y - b.y) >= 50, `${t.id}: ${ps[i][0]} overlaps ${ps[j][0]}`);
    }
    // No prerequisite line runs behind a card (F16): each straight leg of a routed line misses every other card.
    const cards = Object.values(L.pos);
    for (const f of feats) for (const g of f.requires) for (const s of g) {
      const r = B.Character.parseReq(s), a = L.pos[r.id], b = L.pos[f.id];
      if (!a || !b) continue;
      const pts = UI.FeatTree.route(a, b, W, cards);
      if (pts.length === 2) continue;
      for (let k = 1; k < pts.length; k++) {
        const [[x0, y0], [x1, y1]] = [pts[k - 1], pts[k]];
        for (const q of cards) if (q !== a && q !== b) assert.ok(!(q.x < Math.max(x0, x1) + 1 && q.x + W > Math.min(x0, x1) - 1 && q.y < Math.max(y0, y1) && q.y + 50 > Math.min(y0, y1)), `${t.id}: ${r.id} -> ${f.id} behind a card`);
      }
    }
  }
});

test('ui: standing orders answer for a hero, the clock meter and the timeline show, and the view pans', async () => {
  const w = Game.world;
  for (const c of World.party(w)) { c.orders = null; c.control = 'manual'; c.status = G.Character.freshStatus(); c.stamina = G.Character.maxStamina(c); c.wounds = []; }
  w.settings.manual = World.party(w).map((c) => c.id);   // the player runs every hero
  const realTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (f) => realTimeout(f, 0);
  try {
    Game.startBattle({ name: 'Orders', foes: [{ monster: 'koboldBand' }] });
    const enc = w.battle.enc;
    let human = null;
    for (let i = 0; i < 3000 && Game.screen === 'battle' && !Game.ui.result && !human; i++) {
      await new Promise((r) => realTimeout(r, 0));
      if (Game.error) break;
      if (Game.ui.reacting) { find('.popcard.react button.act.none').click(); continue; }
      const cur = enc.phase === 'act' && G.Combat.currentActor(enc);
      if (cur && G.Battle.table(w).characters[cur].side === 'party') human = cur;
    }
    check('orders battle');
    assert.ok(human, 'a party member has the turn');
    Game.render();
    // The clock meter: the overreach band, and the chosen action's ticks on it.
    assert.ok(find('.cmd-head .ap-meter').querySelectorAll('i.reach').length === 1, 'the band within which the hero can react');
    assert.ok(find('.cmd-head .ap-meter').querySelectorAll('i.will').length > 0, 'the chosen action is marked on the clock');
    assert.match(find('.cmd-head .ap-note').textContent, /\+\d+/);
    // The timeline: who acts next, ticks from now, the beat.
    assert.ok(find('.initbar.timeline'), 'the timeline');
    assert.match(find('.initbar.timeline').textContent, /now/);
    assert.match(find('.initbar.timeline').textContent, /beat \+\d+/);
    // The overlay lists each hero's orders and sets them.
    overlay('orders');
    const root = fake.doc.getElementById('modal-root');
    assert.match(root.textContent, /Autopilot and orders/);
    assert.ok(root.querySelectorAll('button[aria-pressed]').length >= World.party(w).length, 'an autopilot toggle a hero');
    assert.ok(root.querySelectorAll('select').length >= 5 * World.party(w).length - 5, 'a select an order a hero (the "ask every time" hero has none)');
    G.Orders.set(World.party(w)[0], 'parry', 'all');
    assert.equal(G.Orders.of(World.party(w)[0]).parry, 'all');
    Game.closeOverlay();
    // The camera stays where the player puts it (the user, 2026-12-18): a fixed view holds across turns.
    Game.ui.camAt = { x: 3, y: 2 };
    Game.render();
    check('pan');
    assert.deepEqual(Game.ui.camAt, { x: 3, y: 2 }, 'the fixed view holds');
    const end = find('.cmd-foot .end');
    if (end) end.click();
    for (let i = 0; i < 200 && Game.screen === 'battle' && enc.phase === 'act' && G.Combat.currentActor(enc) === human; i++) await new Promise((r) => realTimeout(r, 0));
    Game.render();
    check('after the turn');
    assert.deepEqual(Game.ui.camAt, { x: 3, y: 2 }, 'another turn does not move it');
  } finally { globalThis.setTimeout = realTimeout; }
});
