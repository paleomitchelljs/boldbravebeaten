/*
 * The game shell: owns the world, routes between screens, and turns rules-layer results into
 * screen changes. Screens live in src/ui/game/screens/*.js and register themselves in UI.Screens.
 */
(function (G) {
  'use strict';
  const UI = G.UI;
  const { h, toast } = UI;
  const World = G.World;
  const Explore = G.Explore;
  const Battle = G.Battle;

  UI.Screens = UI.Screens || {};

  const Game = {
    world: null,
    screen: 'title',
    ui: {},            // per-screen view state (not saved)
    overlay: null,     // { type: 'sheet' | 'pack' | 'journal' | 'factions' | 'menu' | 'map' | 'text' | 'loot', ... }
    debug: false,
    error: null,
  };

  // ---- Rendering --------------------------------------------------------------------------------
  function render() {
    const root = document.getElementById('app');
    if (!root) return;
    const scroll = window.scrollY;
    root.innerHTML = '';
    document.documentElement.dataset.mode = 'game';
    try {
      const screen = UI.Screens[Game.screen];
      const el = screen(Game);
      root.appendChild(h('div', { class: `game screen-${Game.screen}` }, el));
      renderOverlay();
    } catch (e) {
      console.error(e);
      Game.error = e;
      root.appendChild(h('div', { class: 'game' }, h('div', { class: 'panel stack' }, h('h2', null, 'Something broke on this screen'),
        h('p', { class: 'mono small' }, String(e && e.stack || e)),
        h('div', { class: 'row' },
          h('button', { onclick: () => Game.go(Game.world ? (Game.world.explore ? 'explore' : 'town') : 'title') }, 'Back'),
          Game.world ? h('button', { onclick: () => { Game.save(); toast('Saved'); } }, 'Save anyway') : null))));
    }
    if (Game.screen !== 'explore' && Game.screen !== 'battle') window.scrollTo(0, scroll);
    if (UI.sweepHover) UI.sweepHover();
  }

  function renderOverlay() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = '';
    const o = Game.overlay;
    if (!o) return;
    const maker = UI.Overlays[o.type];
    if (!maker) return;
    const body = maker(Game, o);
    root.appendChild(h('div', { class: 'modal-backdrop game-overlay', onclick: (e) => { if (e.target === e.currentTarget && !o.sticky) Game.closeOverlay(); } }, body));
  }

  UI.Overlays = UI.Overlays || {};

  // `ui`: the new screen's view state to start from (a town's location: { loc }).
  function go(screen, ui) {
    if (Game.ui && Game.ui.mv) Game.ui.mv.destroy();
    if (Game.ui && Game.ui.walk) clearTimeout(Game.ui.walk.timer);
    Game.screen = screen;
    Game.overlay = null;
    Game.ui = Object.assign({}, ui);
    render();
    window.scrollTo(0, 0);
  }

  function openOverlay(type, data) {
    Game.overlay = Object.assign({ type }, data || {});
    if (UI.hideHover) UI.hideHover();
    renderOverlay();
  }
  function closeOverlay() {
    Game.overlay = null;
    renderOverlay();
    if (Game.screen === 'explore' || Game.screen === 'battle') render();
  }

  // ---- Saving ---------------------------------------------------------------------------------
  // The game saves itself only at a rest (a camp, the inn, Rest and repair), on going to another place, and when the
  // app is put away (the user, 2026-11-01: a save on every step made walking stutter on an iPhone).
  // A crossing between open places saves once the walk pauses, not on the step (a save is tens of ms on a phone: the
  // walk hitched after every edge).
  const SAVE_PAUSE = 1500;
  let saveTimer = null;
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      if (Game.ui.walk || Date.now() - (Game.ui.steppedAt || 0) < SAVE_PAUSE) saveSoon(); else save();
    }, SAVE_PAUSE);
  }

  function save(slot) {
    if (!slot || slot === 'auto') { clearTimeout(saveTimer); saveTimer = null; }
    if (!Game.world) return false;
    const ok = G.Save.write(slot || 'auto', Game.world);
    if (!ok && !Game.warnedStorage) { Game.warnedStorage = true; toast('This browser is not saving. Use Menu → Export to keep your game.'); }
    return ok;
  }

  // ---- Messages -----------------------------------------------------------------------------------
  function say(text, cls) {
    World.logLine(Game.world, text, cls);
  }

  // ---- Flow -------------------------------------------------------------------------------------------
  // A new game begins in the chosen start city (start.yaml starts; `startId`), or at `at`, a trial's own start.
  function newGame(specs, at, startId) {
    Game.world = World.create(specs, { go: at, start: startId });
    Game.world.settings.autoRoll = 'all';
    const start = at || World.startGo(startId);
    if (start) { travel(start); return; }
    save();
    go('town');
  }

  function loadWorld(w) {
    Game.world = w;
    go(w.battle ? 'battle' : w.parley ? 'parley' : w.explore ? 'explore' : 'town');
  }

  function travel(exit) {
    Explore.enter(Game.world, exit.to, exit.arrive || '<');
    save();
    go('explore');
  }

  // opts.cross: off an open-world place's edge into the next (its name shown as you come in).
  function takeStairs(def, opts) {
    const w = Game.world;
    const to = G.Content.world.places[def.to];
    if (to.kind === 'town' && !to.map) { Explore.leave(w, def.to); save(); go(w.explore ? 'explore' : 'town'); return; }
    if (def.kind === 'drop') { Explore.fall(w, def); if (World.wiped(w)) { save(); go('gameover'); return; } }
    // Off an edge, you come in across from where you left.
    const from = w.explore ? { place: w.place, x: w.explore.x, y: w.explore.y } : null;
    Explore.enter(w, def.to, def.at || '<', from);
    if (opts && opts.cross) saveSoon(); else save();
    // Across the open world from one place to the one beside it: the same view, the party and the trail behind it
    // moved into the new place's squares, so the walk runs on (no new view, no fresh line-up).
    const was = from && G.Content.world.places[from.place];
    if (opts && opts.cross && Game.screen === 'explore' && Game.ui.mv && Game.ui.mv.shift && was && was.world && to.world && w.explore) {
      const g = Explore.grid(from.place), dx = (was.world[1] - to.world[1]) * g.w, dy = (was.world[0] - to.world[0]) * g.h;
      Game.ui.mv.shift(dx, dy);
      if (Game.ui.mv.el.setAttribute) Game.ui.mv.el.setAttribute('aria-label', `Map of ${to.name}`);
      // The square just left heads the line: the first follower steps onto it, as on any step.
      Game.ui.trail = [from].concat(Game.ui.trail || []).slice(0, UI.ExploreActions.TRAIL).map((t) => ({ x: t.x + dx, y: t.y + dy })); Game.ui.trailAt = w.place;
      Game.ui.prompt = null;
      render();
    } else go('explore');
  }

  // Through a door in a town's streets: the location's people and services, the party still standing in the doorway.
  // `town`: the town record, when the door stands on the overworld (omitted: this place is the town).
  function enterLocation(id, town) {
    save();
    go('town', { loc: id, town: town || null });
  }

  function startBattle(spec, opts) {
    Battle.start(Game.world, spec, opts);
    go('battle');
  }

  function talk(npcId, ctx) {
    G.Parley.start(Game.world, npcId, ctx);
    Game.ui = {};
    Game.screen = 'parley';
    render();
  }

  function endParley() {
    const w = Game.world;
    const ctx = w.parley && w.parley.ctx;
    G.Parley.close(w);
    if (ctx && ctx.type === 'encounter') {
      const pacified = w.flags[ctx.peaceFlag || ''] || (ctx.spec && (ctx.spec.peaceFlags || []).some((f) => w.flags[f]));
      if (pacified) {
        Explore.resolveSquare(w, ctx.x, ctx.y, 'pacified', ctx.spec);
        say('They let you pass.', 'info');
        go('explore');
      } else {
        Game.screen = 'explore';
        Game.ui = { prompt: { type: 'encounter', x: ctx.x, y: ctx.y, def: Explore.cell(w, ctx.x, ctx.y).def, aware: true, afterParley: true } };
        render();
      }
      return;
    }
    // Talk begun inside a building of a walked town goes back inside.
    if (ctx && ctx.type === 'town' && ctx.loc) { go('town', { loc: ctx.loc, town: ctx.town || null }); return; }
    go(w.explore ? 'explore' : 'town');
  }

  // Shown after a battle's result is settled.
  function afterBattle() {
    const w = Game.world;
    if (World.wiped(w)) { go('gameover'); return; }
    go(w.explore ? 'explore' : 'town');
  }

  // Put away (another app, the home screen, a locked phone): save, since a phone may close the page without asking.
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
    if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pagehide', () => save());
  }

  Object.assign(Game, { render, go, openOverlay, closeOverlay, save, say, newGame, loadWorld, travel, takeStairs, enterLocation, startBattle, talk, endParley, afterBattle });
  UI.Game = Game;
})(globalThis.BBB);
