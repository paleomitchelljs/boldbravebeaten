/*
 * Exploring: the dungeon seen from above. Arrow keys or WASD walk (R: auto move, a direction walks on until changed), a click on a square walks there, a click on
 * a person or thing next to you deals with it, a click on a party member opens their sheet. Everything else is
 * an icon with a tooltip; prompts are small cards over the map.
 */
(function (G) {
  'use strict';
  const UI = G.UI;
  const { h, toast, ibtn, icon } = UI;
  const Explore = G.Explore;
  const World = G.World;
  const Bits = UI.Bits;
  const Sprites = UI.Sprites;
  const HOVER_KINDS = new Set(['chest', 'locked', 'door', 'shrine', 'trap', 'stairs', 'enter']);

  // ---- Turning events into screen state ---------------------------------------------------------------
  function handle(game, events) {
    const w = game.world;
    let wander = null;
    for (const e of events) {
      switch (e.type) {
        case 'log': World.logLine(w, e.text, e.cls); break;
        case 'check': World.logLine(w, Bits.checkText(e.r), e.r.ok ? 'find' : 'check'); break;
        case 'bump': game.ui.bump = e.text; break;
        case 'prompt': game.ui.prompt = { type: 'face' }; break;
        case 'encounter': game.ui.prompt = { type: 'encounter', x: e.x, y: e.y, def: e.def, aware: true }; if (e.check) World.logLine(w, Bits.checkText(e.check), 'check'); break;
        case 'unseen':
          if (!(game.ui.prompt && game.ui.prompt.type === 'encounter')) game.ui.prompt = { type: 'encounter', x: e.x, y: e.y, def: e.def, aware: false };
          if (e.check) World.logLine(w, Bits.checkText(e.check), 'find');
          break;
        case 'stairs': game.ui.prompt = { type: 'stairs', def: e.def }; break;
        // A door in a town's streets: straight in.
        case 'enter': stopWalk(game); game.ui.prompt = null; game.enterLocation(e.def.location, e.def.town); return false;
        // Off the edge of an open-world place: straight into the next, no question asked.
        // A walk under way goes on there (takeStairs has drawn it).
        case 'cross': game.ui.prompt = null; game.takeStairs(e.def, { cross: true }); return 'crossed';
        case 'fall': stopWalk(game); game.ui.prompt = null; game.takeStairs(e.def); return false;
        case 'note': game.openOverlay('text', { title: e.title || 'You read', text: e.text }); break;
        case 'loot': game.openOverlay('loot', { title: e.title, lines: e.lines }); break;
        case 'trap': game.ui.hurt = Date.now(); stopWalk(game); break;
        case 'wander': wander = e; break;
        default: break;
      }
    }
    if (World.wiped(w)) { game.go('gameover'); return false; }
    if (wander) {
      stopWalk(game);
      World.logLine(w, wander.spec.text || 'Something finds you.', 'fight');
      World.logLine(w, Bits.checkText(wander.check), wander.check.ok ? 'find' : 'check');
      if (wander.check.ok) World.logLine(w, 'You hear them coming.', 'info');
      const surprise = World.active(w).some((c) => G.Character.rank(c, 'danger_sense')) ? null : wander.surprise;
      game.startBattle(wander.spec, { surprise, factor: 0.5, ctx: {} });
      return false;
    }
    return true;
  }

  // A trap's blow is the combat engine's, which is async: its harm comes as `pending` events, shown when they land.
  function act(game, fn) {
    const out = fn();
    const events = out && out.events ? out.events : [];
    if (out && out.pending) out.pending.then((more) => { if (more && more.length && handle(game, more)) game.render(); }).catch((e) => { game.error = e; });
    const done = handle(game, events);
    if (done === true) game.render();
    return done;
  }

  const locked = (game) => game.ui.prompt && game.ui.prompt.type === 'encounter' && game.ui.prompt.aware;

  // The party walks in a line: each follower stands where the one ahead stood a step ago.
  // The trail belongs to its place: through a door or stair it starts again (else followers stood at the old place's
  // squares, by the exit just taken); a crossing between open places moves it instead (game.js takeStairs).
  function trail(game) {
    if (!game.ui.trail || game.ui.trailAt !== game.world.place) { game.ui.trail = []; game.ui.trailAt = game.world.place; }
    return game.ui.trail;
  }

  const TRAIL = 12;
  function step(game, d) {
    if (locked(game)) { toast('They have seen you. Fight or talk.'); return false; }
    game.ui.prompt = null;
    const ex = game.world.explore;
    // Walking into a recruit: a word with them instead of a step.
    const rec = recruitAt(game, ex.x + Explore.DIRS[d][0], ex.y + Explore.DIRS[d][1]);
    if (rec) { game.openOverlay('recruit', { id: rec }); return false; }
    const before = { x: ex.x, y: ex.y };
    let moved = false;
    const ok = act(game, () => { const r = Explore.go(game.world, d); moved = r.moved; return r; });
    if (moved) { const t = trail(game); t.unshift(before); t.length = Math.min(t.length, TRAIL); }
    if (moved || ok === 'crossed') game.ui.steppedAt = Date.now();
    return ok === 'crossed' || (ok && moved);
  }

  function stopWalk(game) { if (game.ui.walk) { clearTimeout(game.ui.walk.timer); game.ui.walk = null; } }

  // Walking a path: a step every STEP_MS; the figures glide at GLIDE squares a second, so each reaches its square just
  // before the next step (a walking pace, not a run) and the walk plays straight through.
  const STEP_MS = 220, GLIDE = 5;

  // Click to walk: one step at a time, stopping at anything that needs an answer.
  // `then`: a last step (off the map's edge, into the next place).
  function walkTo(game, x, y, then) {
    stopWalk(game);
    const dirs = Explore.path(game.world, x, y);
    if (!dirs.length) return false;
    if (then != null) dirs.push(then);
    const run = { dirs, timer: null };
    game.ui.walk = run;
    const next = () => {
      if (game.ui.walk !== run || game.screen !== 'explore' || game.overlay) { return; }
      const d = run.dirs.shift();
      if (d == null) { game.ui.walk = null; return; }
      const before = game.world.explore.x + ',' + game.world.explore.y;
      const moved = step(game, d);
      if (game.ui.walk !== run) return;
      if (!moved || game.ui.prompt || !run.dirs.length) { if (game.ui.walk === run) game.ui.walk = null; return; }
      void before;
      run.timer = setTimeout(next, STEP_MS);
    };
    next();
    return true;
  }

  // Auto move (settings.autoMove): with it on, a direction walks that way, a step every STEP_MS, on through the edge of
  // one open place into the next, until another direction, auto move turned off, a click elsewhere, or anything that
  // stops a walk (a wall, a prompt, an overlay).
  const auto = (game) => !!game.world.settings.autoMove;
  function autoWalk(game, d) {
    stopWalk(game);
    const run = { timer: null };
    game.ui.walk = run;
    const next = () => {
      if (game.ui.walk !== run || !auto(game) || game.screen !== 'explore' || game.overlay) { if (game.ui.walk === run) game.ui.walk = null; return; }
      const moved = step(game, d);
      if (game.ui.walk !== run) return;
      if (!moved || game.ui.prompt) { game.ui.walk = null; return; }
      run.timer = setTimeout(next, STEP_MS);
    };
    next();
  }

  // A direction from the keys or the pad: one step, or with auto move on, a walk that way. The figures take STEP_MS a
  // square, so a press that comes sooner waits for the step under way (the latest press only), and a held key's repeats
  // (`held`) are let go till then: the party never runs ahead of its picture.
  function press(game, d, held) {
    const go = () => { if (auto(game)) autoWalk(game, d); else step(game, d); };
    const due = (game.ui.steppedAt || 0) + STEP_MS - Date.now();
    if (due > 0 && held) return;
    stopWalk(game);
    if (due <= 0) { go(); return; }
    const run = { timer: null };
    game.ui.walk = run;
    run.timer = setTimeout(() => {
      if (game.ui.walk !== run) return;
      game.ui.walk = null;
      if (game.screen === 'explore' && !game.overlay) go();
    }, due);
  }

  function toggleAuto(game) {
    game.world.settings.autoMove = !auto(game);
    if (!auto(game)) stopWalk(game);
    toast(auto(game) ? 'Auto move on' : 'Auto move off');
    game.render();
  }

  function interact(game) {
    const w = game.world;
    const f = Explore.facing(w);
    if (!f.actions.length && f.kind !== 'door') { toast(f.kind === 'wall' || f.kind === 'rock' ? 'Just a wall.' : 'Nothing to do here.'); return; }
    if (f.kind === 'door') { step(game, w.explore.dir); return; }
    game.ui.prompt = { type: 'face' };
    game.render();
  }

  function search(game) { game.ui.prompt = null; act(game, () => Explore.search(game.world)); }

  async function camp(game) {
    const w = game.world;
    if (game.ui.busy) return;
    game.ui.busy = true;
    const r = await G.Town.campRest(w);
    game.ui.busy = false;
    if (r.interrupted) {
      World.logLine(w, 'Something in the dark wakes you.', 'fight');
      if (r.check) World.logLine(w, Bits.checkText(r.check), 'check');
      const surprise = World.active(w).some((c) => G.Character.rank(c, 'danger_sense')) ? null : r.surprise;
      game.startBattle(r.interrupted, { surprise, factor: 0.5, ctx: { camp: true } });
      return;
    }
    const herb = G.Skills.bestCheck(World.active(w), 'herbalism', 8, 0);
    const lines = r.lines.slice();
    if (herb.ok && G.Character.skill(G.Skills.best(World.active(w), 'herbalism'), 'nature')) { World.addGood(w, 'herbs', 1 + (herb.margin >= 4 ? 1 : 0)); lines.push('A forager among you finds hedge herbs.'); }
    game.save();
    // Anyone with a feat to spend can train before breaking camp.
    const spare = World.living(w).reduce((t, c) => t + Math.max(0, G.Character.featBudget(c) - G.Character.featCount(c)), 0);
    const actions = spare ? [{ label: `Train (${spare} feat${spare === 1 ? '' : 's'} to spend)`, onclick: () => game.openOverlay('train') }] : [];
    game.openOverlay('text', { title: 'You make camp', text: G.Calendar.describe(w) + '\n' + (lines.length ? lines.join('\n') : 'Eight hours of rest. Everyone wakes restored.'), actions });
    game.render();
  }

  function toggleSneak(game) {
    const ex = game.world.explore;
    ex.sneak = !ex.sneak;
    World.logLine(game.world, ex.sneak ? 'You move softly and slowly. Heavy armor still rings.' : 'You walk normally.', 'info');
    game.render();
  }

  // ---- Prompts --------------------------------------------------------------------------------------------
  function startFight(game, p, ambush) {
    const w = game.world;
    const spec = Explore.encounterSpec(w, p.def);
    const opts = { ctx: { x: p.x, y: p.y, back: true } };
    if (ambush) { opts.surprise = 'enemy'; opts.factor = G.Battle.ambushFactor(w); World.logLine(w, 'You strike from hiding.', 'fight'); }
    game.startBattle(Object.assign({ name: p.def.label }, spec), opts);
  }

  const closeBtn = (game) => ibtn('close', 'Close', () => { game.ui.prompt = null; game.render(); }, { cls: 'tiny', size: 12 });

  function encounterPrompt(game, p) {
    const w = game.world;
    const spec = Explore.encounterSpec(w, p.def);
    const label = p.def.label || 'Foes';
    const parley = spec.parley && !p.afterParley ? G.Content.world.npcs[spec.parley] : null;
    const look = Sprites.forEncounter(spec);
    const face = Sprites.portrait({ side: 'enemy', sprite: look.kind === 'orc' && !look.tint && !look.art ? null : { kind: look.kind, tint: look.tint, art: look.art, artTint: look.artTint }, name: label }, 40);
    return h('section', { class: 'popcard encounter' },
      h('div', { class: 'popcard-head' }, face, h('div', { class: 'stack tight grow' }, h('h3', null, label), h('span', { class: 'small ' + (p.aware ? 'bad' : 'muted') }, p.aware ? 'They have seen you' : 'Unaware of you')), p.aware ? null : closeBtn(game)),
      spec.text ? h('p', { class: 'muted small' }, spec.text) : null,
      p.afterParley ? h('p', { class: 'small bad' }, 'The talking is over.') : null,
      h('div', { class: 'row' },
        h('button', { class: 'primary', onclick: () => startFight(game, p, !p.aware) }, icon('sword', 14), p.aware ? 'Fight' : 'Ambush'),
        parley ? h('button', { onclick: () => game.talk(spec.parley, { type: 'encounter', x: p.x, y: p.y, spec }) }, `Talk to ${parley.name}`) : null,
        !p.aware ? h('button', { onclick: () => { game.ui.prompt = null; game.render(); } }, 'Leave them') : null,
        UI.tip(p.aware ? 'They know you are here. You can flee once the fight starts, but they are quicker than most.' : 'Sneaking past is possible: stay quiet (H) and keep your distance, or you may wake them. An ambush costs them part of their first round.', 'About this meeting')));
  }

  function facePrompt(game) {
    const w = game.world;
    const f = Explore.facing(w);
    if (!f.actions.length) return null;
    return h('section', { class: 'popcard' },
      h('div', { class: 'popcard-head' }, h('h3', { class: 'grow' }, f.label), closeBtn(game)),
      f.text ? h('p', { class: 'muted small' }, f.text) : null,
      h('div', { class: 'stack tight' }, f.actions.map((a, i) => h('button', { class: 'act', onclick: () => doAction(game, f, a),
        title: a.skill ? `${G.Skills.defs()[a.skill].name} check: d10 +${G.Skills.mod(a.who || World.active(w)[0], a.skill)} against ${a.tn}${a.who ? ` (${a.who.name}, the best at it)` : ''}` : null },
        h('span', null, i < 9 ? h('kbd', null, String(i + 1)) : null, ' ', a.label),
        a.skill ? h('span', { class: 'small muted num' }, odds(G.Skills.mod(a.who || World.active(w)[0], a.skill), a.tn)) : null))));
  }

  // The chance a d10 + mod check meets the target number, as a percentage.
  function odds(mod, tn) {
    if (typeof tn !== 'number') return '';
    const need = tn - mod;
    return `${Math.round(Math.max(0, Math.min(10, 11 - need)) * 10)}%`;
  }

  function doAction(game, f, a) {
    const w = game.world;
    if (a.id === 'service') { game.ui.prompt = { type: 'service', x: f.x, y: f.y, i: a.alt }; game.render(); return; }
    if (a.id === 'talk') { const def = Explore.cell(w, f.x, f.y).def; game.talk(def.npc, { type: 'npc', x: f.x, y: f.y }); return; }
    if (a.id === 'fight' || a.id === 'ambush') { startFight(game, { x: f.x, y: f.y, def: Explore.cell(w, f.x, f.y).def, aware: a.id === 'fight' }, a.id === 'ambush'); return; }
    if (a.id === 'parley') { const def = Explore.cell(w, f.x, f.y).def; const spec = Explore.encounterSpec(w, def); game.talk(spec.parley, { type: 'encounter', x: f.x, y: f.y, spec }); return; }
    act(game, () => Explore.act(w, a.id, a.alt));
    const now = Explore.facing(w);
    if (!now.actions.length) game.ui.prompt = null;
    game.render();
  }

  // A village person's service (the town's shop, healer or trainer panel), from their square.
  function servicePrompt(game, p) {
    const def = Explore.cell(game.world, p.x, p.y).def;
    const s = Explore.serviceList(def)[p.i];
    if (!s) return null;
    return h('section', { class: 'popcard service' },
      h('div', { class: 'popcard-head' }, h('h3', { class: 'grow' }, def.label || s.name), closeBtn(game)),
      UI.TownService(game, s));
  }

  function stairsPrompt(game, p) {
    const to = G.Content.world.places[p.def.to];
    const drop = p.def.kind === 'drop';
    return h('section', { class: 'popcard' },
      h('div', { class: 'popcard-head' }, icon('door', 18), h('h3', { class: 'grow' }, p.def.label || (drop ? 'A drop' : 'Stairs'))),
      drop ? h('p', { class: 'muted small' }, 'There is no climbing back up.') : null,
      h('div', { class: 'row' },
        h('button', { class: 'primary', onclick: () => game.takeStairs(p.def) }, to.kind === 'town' && !to.map ? `Leave for ${to.name}` : drop ? `Drop down to ${to.name}` : `Go to ${to.name}`),
        h('button', { onclick: () => { game.ui.prompt = null; game.render(); } }, 'Stay')));
  }

  // ---- The scene the map view draws -----------------------------------------------------------------------------
  // Squares that hold something with a body: monsters and people.
  function bodies(game) {
    const w = game.world;
    const g = Explore.here(w);
    const key = w.place;
    if (game.ui.bodiesFor === key) return game.ui.bodies;
    const list = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      const def = g.legend[g.rows[y][x]];
      if (def && (def.kind === 'monster' || def.kind === 'npc')) list.push({ x, y, def });
    }
    game.ui.bodiesFor = key; game.ui.bodies = list;
    return list;
  }

  const SPREAD = [[[0, 0]], [[-0.22, 0.04], [0.22, -0.04]], [[-0.3, 0.1], [0.3, 0.1], [0, -0.14]]];

  // The groups and people standing on the map (legend squares), facing `ex` (the party). `skip`: squares not to draw
  // (groups in a fight under way, drawn as fighters).
  function drawBodies(game, sc, ex, skip) {
    const w = game.world;
    for (const b of bodies(game)) {
      if ((sc.seen && !sc.seen(b.x, b.y)) || (skip && skip[b.x + ',' + b.y])) continue;
      const c = Explore.peek(w, b.x, b.y);
      const st = c.st || {};
      if (b.def.kind === 'monster') {
        if (st.done) continue;
        const spec = Explore.encounterSpec(w, b.def);
        const looks = Sprites.encounterLooks(spec);
        const n = Math.min(3, Sprites.crowd(spec));
        SPREAD[n - 1].forEach(([dx, dy], i) => { const look = looks[i % looks.length]; sc.actors.push({ id: `m${b.x},${b.y},${i}`, x: b.x + dx, y: b.y + dy, kind: look.kind, tint: look.tint, size: look.size, art: look.art, artTint: look.artTint, artScale: look.artScale, artSize: look.artSize, tag: 'enemy', flip: ex.x < b.x, sleep: !!(b.def.asleep && !st.woken), ring: st.pacified ? 'rgba(120,230,160,0.7)' : null, phase: i * 2 + b.x }); });
      } else {
        if (c.kind !== 'npc') continue; // not here now (`when`)
        const npc = G.Content.world.npcs[b.def.npc] || {};
        const look = Sprites.lookFor(b.def.sprite || npc.sprite || 'wizard', npc.name || b.def.label);
        sc.actors.push({ id: `n${b.x},${b.y}`, x: b.x, y: b.y, kind: look.kind, tint: look.tint, size: look.size, art: look.art, artTint: look.artTint, artScale: look.artScale, artSize: look.artSize, tag: 'npc', flip: ex.x < b.x, ring: 'rgba(120,190,255,0.55)', phase: b.y });
      }
    }
  }

  function scene(game) {
    const w = game.world;
    const g = Explore.here(w);
    const ex = w.explore;
    const ms = World.mapState(w, w.place);
    const members = World.active(w);
    const tr = trail(game);
    const cfg = G.CONFIG.game;
    const p = Explore.place(w);
    const sc = {
      w: g.w, h: g.h,
      tileset: p.look && p.look.tileset,
      // The map view keeps the ground and walls drawn until this changes (a door opened, a secret found).
      tileKey: Explore.tileKey(w, w.place),
      cell: (x, y) => Explore.peek(w, x, y),
      // The open world's square of this place's 0,0: per-square picks are keyed on it, so nothing shifts at an edge.
      worldAt: p.world ? Explore.origin(w.place) : null,
      // Past a way out on the map's edge, its ground runs on a few squares, so the road visibly leaves the map.
      // Elsewhere outdoors the edge's own wall runs on (the swamp's jungle, not the temple wall the tileset is named for).
      outside: (x, y) => {
        // The open world: past the edge lies the next place, drawn as it is there (the sea where there is none).
        if (p.world) return Explore.across(w.place, x, y);
        const e = Explore.beyond(w.place, x, y);
        if (e) { const c = Explore.peek(w, e.x, e.y); return { ch: '.', kind: 'floor', ground: c.ground, st: {} }; }
        if (!p.open) return null;
        const c = Explore.peek(w, Math.max(0, Math.min(g.w - 1, x)), Math.max(0, Math.min(g.h - 1, y)));
        return c && c.kind === 'wall' && c.ground ? c : null;
      },
      // Rock (' ' in a map) is never shown: it is the dark beyond the place, a drop off a wall top or solid earth.
      // The road past a way out shows once the way out has been seen.
      seen: (x, y) => {
        if (ms.seen[x + ',' + y] && Explore.peek(w, x, y).kind !== 'rock') return true;
        // Outdoors the land goes on past the edge (drawn as the place's wall: forest, hills, tall grass).
        if (p.open && (x < 0 || y < 0 || x >= g.w || y >= g.h)) return true;
        const e = Explore.beyond(w.place, x, y);
        return !!e && !!ms.seen[e.x + ',' + e.y];
      },
      // The camera may look three squares past an edge with a way out on it, to show the road leaving.
      // In the open world the camera keeps the party in the middle up to the edge: the next place shows past it.
      margin: p.world ? { l: 9, r: 9, t: 9, b: 9 } : Explore.exits(w.place).reduce((m, e) => { if (e.dx < 0) m.l = 3; if (e.dx > 0) m.r = 3; if (e.dy < 0) m.t = 3; if (e.dy > 0) m.b = 3; return m; }, {}),
      // Light and vision (Explore.lightRadius): no circle outdoors or where the place is lit throughout; under a roof
      // or ground the party's carried light and the place's own lights (lamps, braziers, lava).
      light: Explore.litThroughout(w) ? null : { x: ex.x, y: ex.y, r: Explore.lightRadius(w) },
      lights: Explore.litThroughout(w) ? null : Explore.lights(w.place),
      glow: { x: ex.x, y: ex.y, r: Explore.lightRadius(w) },
      // The hour's light over the open world (calendar parts' `tint`); none under a roof or ground.
      ambient: G.Content.world.places[w.place] && G.Content.world.places[w.place].open && G.Calendar.tint ? G.Calendar.tint(w) : null,
      cam: { x: ex.x, y: ex.y },
      // No hover outline on the party's own square (it framed the lead like a selection).
      self: { x: ex.x, y: ex.y },
      actors: [], marks: [],
      describe: (x, y) => {
        const c = Explore.peek(w, x, y);
        if (!sc.seen(x, y)) return '';
        if (c.kind === 'monster' && !(c.st && (c.st.done || c.st.pacified))) return c.def.label || 'Foes';
        if (c.kind === 'npc') return c.def.npc ? G.Content.world.npcs[c.def.npc].name : c.def.label;
        // Only what can be dealt with or gone through; scenery (trees, ferns, rocks) goes unlabelled.
        return HOVER_KINDS.has(c.kind) && c.def && c.def.label ? c.def.label : '';
      },
    };
    // A follower clustered beside the leader keeps off a wall: in a doorway or a narrow hall it stands behind instead.
    const solid = (x, y) => { const c = sc.cell(x, y); return !c || c.kind === 'wall' || c.kind === 'rock' || !!(c.def && c.def.wall); };
    const squeeze = ([dx, dy]) => {
      if ((dx < 0 && solid(ex.x - 1, ex.y)) || (dx > 0 && solid(ex.x + 1, ex.y))) {
        const back = solid(ex.x, ex.y + 1) ? -1 : 1;
        return [0, dy + back * Math.abs(dx)];
      }
      return [dx, dy];
    };
    // Before the party has walked far enough to string out, each follower takes its own open square behind or beside
    // the leader (figures stacked on one square clip: the critique of 2026-12-07); a tight cluster only when none is open.
    const taken = new Set([ex.x + ',' + ex.y]);
    const following = G.Companions ? G.Companions.following(w) : [], beasts = following.filter((f) => f.beast);
    for (let j = 0; j < members.length - 1 + beasts.length; j++) if (tr[j]) taken.add(Math.round(tr[j].x) + ',' + Math.round(tr[j].y));
    const open = (x, y) => { if (taken.has(x + ',' + y) || solid(x, y)) return false; const c = Explore.peek(w, x, y); return !c.solid && c.kind !== 'water' && c.kind !== 'stairs' && c.kind !== 'npc' && c.kind !== 'monster'; };
    const NEAR = [[0, 1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, 2], [-1, 2], [1, 2], [0, -1]];
    const spot = (i) => {
      for (const [dx, dy] of NEAR) if (open(ex.x + dx, ex.y + dy)) { taken.add((ex.x + dx) + ',' + (ex.y + dy)); return { x: ex.x + dx, y: ex.y + dy }; }
      const off = squeeze(SPREAD[2][(i - 1) % 3] || [0, 0]);
      return { x: ex.x + off[0], y: ex.y + off[1] + 0.12 };
    };
    members.forEach((m, i) => {
      const at = i === 0 ? { x: ex.x, y: ex.y } : (tr[i - 1] || spot(i));
      const L = Sprites.look(m);
      sc.actors.push({ id: m.id, x: at.x, y: at.y, kind: L.kind, tint: L.tint, size: L.size, art: L.art, artTint: L.artTint, artScale: L.artScale, artSize: L.artSize, tag: 'party', speed: GLIDE, phase: i, ring: i === 0 && ex.sneak ? 'rgba(150,200,255,0.8)' : null, alpha: ex.sneak ? 0.8 : 1, who: m.id });
    });
    // Beasts walk behind the party; a watcher (Krishina's falcon) keeps at its owner's shoulder.
    const pet = (id, at, L, phase) => sc.actors.push({ id, x: at.x, y: at.y, kind: L.kind, tint: L.tint, size: L.size, art: L.art, artTint: L.artTint, artScale: L.artScale, artSize: L.artSize, tag: 'party', speed: GLIDE, phase, alpha: ex.sneak ? 0.8 : 1 });
    beasts.forEach((f, k) => { const i = members.length + k; pet(f.beast.id, tr[i - 1] || spot(i), Sprites.look(f.beast), i); });
    for (const f of following.filter((x) => x.watcher)) {
      const o = sc.actors.find((a) => a.id === f.owner.id), side = solid(Math.round(o.x) + 1, Math.round(o.y)) ? -1 : 1;
      pet('watcher-' + f.owner.id, { x: o.x + 0.55 * side, y: o.y + 0.08 }, { kind: 'rogue', tint: '', size: 0.6, art: f.watcher.art, artScale: 1 }, 3);
    }
    drawBodies(game, sc, ex);
    for (const m of milling(game, sc)) {
      const L = Sprites.look({ look: m.r.look, name: m.r.name });
      sc.actors.push({ id: 'recruit-' + m.r.id, x: m.x, y: m.y, kind: L.kind, tint: L.tint, size: L.size, art: L.art, artTint: L.artTint, artScale: L.artScale, artSize: L.artSize, tag: 'npc', speed: 2.5, recruit: m.r.id });
    }
    if (game.ui.prompt && game.ui.prompt.type === 'face') { const f = Explore.front(w); sc.marks.push({ x: f.x, y: f.y, type: 'select' }); }
    return sc;
  }

  // ---- Recruits milling about (the user, 2026-11-01): heroes waiting in this place who will join the party
  // (start.yaml recruits). Where each stands is for the eye only, not saved: now and then a step, within a few squares
  // of home, never onto anyone else.
  const mixHash = (s, n) => { let x = n | 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; x ^= x >>> 15; x = Math.imul(x, 2246822507); return (x ^ (x >>> 13)) >>> 0; };
  function milling(game, sc) {
    const w = game.world;
    const list = World.recruits(w, w.place);
    if (!list.length) return [];
    const m = game.ui.mill || (game.ui.mill = {});
    const tick = Math.floor((typeof performance !== 'undefined' ? performance.now() : 0) / 1400);
    const busy = (x, y, id) => (sc.actors || []).some((a) => Math.round(a.x) === x && Math.round(a.y) === y) || list.some((r) => r.id !== id && m[r.id] && m[r.id].x === x && m[r.id].y === y);
    return list.map((r) => {
      const s = m[r.id] || (m[r.id] = { x: r.at[0], y: r.at[1], t: tick });
      if (s.t !== tick) {
        s.t = tick;
        const k = mixHash(r.id, tick);
        if (k % 3 === 0) {
          const d = Explore.DIRS[(k >>> 3) % 4], nx = s.x + d[0], ny = s.y + d[1], c = Explore.peek(w, nx, ny);
          const near = Math.abs(nx - r.at[0]) <= 3 && Math.abs(ny - r.at[1]) <= 3;
          if (near && !c.solid && c.kind !== 'wall' && c.kind !== 'water' && c.kind !== 'stairs' && !busy(nx, ny, r.id)) { s.x = nx; s.y = ny; }
        }
      }
      return { r, x: s.x, y: s.y };
    });
  }
  function recruitAt(game, x, y) {
    const sc = game.ui.lastScene;
    if (!sc) return null;
    for (const a of sc.actors) if (a.recruit && Math.round(a.x) === x && (Math.round(a.y) === y || Math.round(a.y) - 1 === y)) return a.recruit;
    return null;
  }

  // Which party member (if any) is drawn at this square? Figures stand a tile and a bit tall.
  function memberAt(game, x, y) {
    const sc = game.ui.lastScene;
    if (!sc) return null;
    for (const a of sc.actors) if (a.tag === 'party' && Math.round(a.x) === x && (Math.round(a.y) === y || Math.round(a.y) - 1 === y)) return a.who;
    return null;
  }

  function onCell(game, x, y) {
    const w = game.world;
    if (game.overlay) return;
    const rec = recruitAt(game, x, y);
    if (rec) { stopWalk(game); game.openOverlay('recruit', { id: rec }); return; }
    const g = Explore.here(w);
    // Off the map: the road running on past a way out, or the dark beside it, walks to that way out (the nearest
    // within three squares of where the click meets the edge).
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) {
      const cx = Math.max(0, Math.min(g.w - 1, x)), cy = Math.max(0, Math.min(g.h - 1, y));
      let best = Explore.beyond(w.place, x, y), bd = best ? 0 : 4;
      if (!best) for (const e of Explore.exits(w.place)) { const d = Math.abs(e.x - cx) + Math.abs(e.y - cy); if (d < bd) { bd = d; best = e; } }
      // In the open world, on along the way off the edge into the next place.
      const on = best && Explore.edgeWay(w.place, best.x, best.y);
      const out = on ? (on.dx === 1 ? 1 : on.dx === -1 ? 3 : on.dy === 1 ? 2 : 0) : null;
      if (best && w.explore.x === best.x && w.explore.y === best.y) { if (out != null) step(game, out); return; }
      if (best && !walkTo(game, best.x, best.y, out)) toast('No way through to there.');
      return;
    }
    // A door the party stands in (just come out of it): back in.
    if (Explore.peek(w, x, y).kind === 'enter' && w.explore.x === x && w.explore.y === y) { stopWalk(game); game.enterLocation(Explore.peek(w, x, y).def.location, Explore.peek(w, x, y).def.town); return; }
    // A way out with one of the party standing on it (or just below it) is walked to, not the sheet of who is there.
    const way = Explore.peek(w, x, y).kind === 'stairs' || Explore.peek(w, x, y).kind === 'enter' || Explore.exits(w.place).some((e) => e.x === x && e.y === y);
    const who = way ? null : memberAt(game, x, y);
    if (who) { game.openOverlay('sheet', { id: who }); return; }
    const ex = w.explore;
    stopWalk(game);
    const dx = x - ex.x, dy = y - ex.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      step(game, dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : 0);
      return;
    }
    if (!walkTo(game, x, y)) {
      const c = Explore.peek(w, x, y);
      if (c.kind === 'wall' || c.kind === 'rock') return;
      if (!game.ui.lastScene || !game.ui.lastScene.seen(x, y)) { toast('You have not seen that far.'); return; }
      toast('No way through to there.');
    }
  }

  // ---- The screen ------------------------------------------------------------------------------------------------
  function logBox(game) {
    const lines = game.world.log.slice(-(game.ui.logOpen ? 40 : 2));
    const open = !!game.ui.logOpen;
    const box = h('div', { class: 'logbox' + (open ? ' open' : ''), role: 'log', 'aria-live': 'polite', title: open ? 'Click to shrink' : 'Click to read more', onclick: () => { game.ui.logOpen = !open; game.render(); } },
      lines.map((l) => h('p', { class: 'l ' + l.cls }, l.text)));
    if (open) setTimeout(() => { box.scrollTop = box.scrollHeight; }, 0);
    return box;
  }

  function dock(game) {
    return h('div', { class: 'dock' }, World.party(game.world).map((c) => {
      const max = G.Character.maxStamina(c);
      const down = c.status.dead || c.status.unconscious;
      const hurt = G.Character.describeWounds(c).map((x) => `${x.name.toLowerCase()} ${x.sev}`).join(', ');
      // Out of a fight the arrows are the party's (world.supplies).
      const warn = c.status.dead ? [] : G.Character.gearWarnings(c, (game.world.supplies.arrows || 0) + (game.world.supplies.bodkins || 0));
      return h('button', { class: 'dock-member' + (down ? ' down' : ''), title: `${c.name} · L${c.level} · stamina ${c.stamina}/${max}${hurt ? ` · wounds: ${hurt}` : ''}${c.status.dead ? ' · dead' : down ? ' · down' : ''}${warn.map((x) => ' · ' + x.text).join('')}. Click for the sheet.`, onclick: () => game.openOverlay('sheet', { id: c.id }) },
        Sprites.portrait(c, 40),
        UI.bar(c.stamina, max),
        hurt ? h('span', { class: 'dock-hurt' }, '−' + hurt) : null,
        warn.length ? h('span', { class: 'dock-warn', 'aria-label': warn.map((x) => x.text).join('; ') }, '⚠') : null);
    }));
  }

  UI.ExploreBodies = drawBodies;

  // The view's shape follows the window (rules.yaml game.view): squares about as large on screen as the art is drawn,
  // as many as fit, within bounds; a narrow screen keeps `minCols` across with smaller squares and spends its height
  // on more rows. Without a window (tests) it is the old 15 × 10.
  // `x` {w, h}: pixels more the screen takes (the battle's command pane beside the map, or under it).
  function viewShape(x) {
    const V = (G.CONFIG.game && G.CONFIG.game.view) || {};
    if (typeof window === 'undefined' || !window.innerWidth || !V.cell) return { cols: 15, rows: 10 };
    x = x || {};
    const availW = Math.min(window.innerWidth - (V.chromeW || 0), V.maxW || Infinity) - (x.w || 0), availH = window.innerHeight - (V.chromeH || 0) - (x.h || 0);
    const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
    const cell = Math.min(V.cell, availW / V.minCols);
    let cols = clamp(Math.floor(availW / cell), V.minCols, V.maxCols);
    if (cols % 2 === 0) cols--; // odd: the party stands in the middle
    return { cols, rows: clamp(Math.floor(availH / cell), V.minRows, V.maxRows) };
  }

  UI.Screens.explore = function (game) {
    const w = game.world;
    if (!w.explore) return h('p', null, 'You are not in a dungeon.');
    const ex = w.explore;
    const p = Explore.place(w);
    if (!game.ui.mv) {
      UI.MapView.preload();
      // UI.wideView ({cols, rows, scale}): a bigger view, for screenshots of a whole map (tools/shot.sh).
      const wv = UI.wideView || {};
      const vs = viewShape();
      game.ui.mvShape = vs.cols + 'x' + vs.rows;
      game.ui.mv = UI.MapView.create({ cols: wv.cols || vs.cols, rows: wv.rows || vs.rows, scale: wv.scale || UI.MapView.scaleFor(w.place, 3), label: `Map of ${p.name}`, scene: () => (game.ui.lastScene = scene(game)), onCell: (x, y) => onCell(game, x, y) });
      game.ui.mv.start();
    }
    trail(game);
    const pr = game.ui.prompt;
    let prompt = null;
    if (pr) {
      if (pr.type === 'encounter') prompt = encounterPrompt(game, pr);
      else if (pr.type === 'stairs') prompt = stairsPrompt(game, pr);
      else if (pr.type === 'face') prompt = facePrompt(game);
      else if (pr.type === 'service') prompt = servicePrompt(game, pr);
    }
    return h('div', { class: 'explore' },
      Bits.topBar(game, { title: (Explore.siteAt(p, ex.x, ex.y) ? Explore.siteAt(p, ex.x, ex.y) + ' · ' : '') + p.name, mapToggle: true }),
      h('div', { class: 'stage' + (UI.cleanMap ? ' clean' : '') },
        game.ui.mv.el,
        dock(game),
        walkPad(game),
        h('div', { class: 'toolbar' },
          ibtn('hand', 'Interact with what is in front of you (F)', () => interact(game)),
          ibtn('search', 'Search nearby for traps and hidden doors (X)', () => search(game)),
          ibtn('eye', ex.sneak ? 'Sneaking: slower and quieter (H)' : 'Sneak: slower and quieter (H)', () => toggleSneak(game), { on: ex.sneak }),
          ibtn('tent', 'Make camp and rest (C)', () => camp(game)),
          ibtn('scroll', 'Map: here and the world (M)', () => game.openOverlay('map'))),
        ex.sneak ? h('span', { class: 'chip ok sneak-chip' }, 'Sneaking') : null,
        prompt,
        logBox(game)));
  };

  // A pad to walk by on a touch screen (F18; css shows it only for a coarse pointer): a step a tap, as the arrow keys;
  // the middle deals with what is in front, as F; the corner turns auto move on and off, as R.
  function walkPad(game) {
    const b = (label, aria, dir, cls) => h('button', { class: 'pan-btn ' + cls, type: 'button', 'aria-label': aria, title: aria, onclick: () => { if (dir == null) { stopWalk(game); interact(game); } else press(game, dir); } }, label);
    const on = auto(game);
    return h('div', { class: 'pan-pad walk-pad', role: 'group', 'aria-label': 'Walk', ontouchend: Bits.padTap },
      b('▲', 'North', 0, 'n'), b('◀', 'West', 3, 'w'), b('✋', 'Deal with what is in front', null, 'c'), b('▶', 'East', 1, 'e'), b('▼', 'South', 2, 's'),
      h('button', { class: 'pan-btn auto' + (on ? ' on' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', 'aria-label': 'Auto move (R)', title: 'Auto move (R)', onclick: () => toggleAuto(game) }, 'Auto'));
  }

  // ---- Keys ---------------------------------------------------------------------------------------------------------
  if (typeof document !== 'undefined' && !UI._exploreKeys) {
    UI._exploreKeys = true;
    document.addEventListener('keydown', (e) => {
      const game = UI.Game;
      if (!game || game.screen !== 'explore' || game.overlay || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
      if (document.querySelector('#modal-root .modal-backdrop')) return;
      const k = e.key.toLowerCase();
      const dir = { w: 0, arrowup: 0, d: 1, arrowright: 1, s: 2, arrowdown: 2, a: 3, arrowleft: 3 }[k];
      if (dir != null) { e.preventDefault(); if (!e.repeat || !auto(game)) press(game, dir, e.repeat); return; }
      const map = { f: () => interact(game), ' ': () => interact(game), x: () => search(game), c: () => camp(game), h: () => toggleSneak(game), m: () => game.openOverlay('map'), r: () => toggleAuto(game), v: () => Bits.toggleCleanMap(game), escape: () => { stopWalk(game); if (game.ui.prompt && !locked(game)) { game.ui.prompt = null; game.render(); } } };
      if (map[k]) { e.preventDefault(); map[k](); return; }
      const n = Number(k);
      if (n >= 1 && n <= 9) { const b = document.querySelectorAll('.screen-explore .popcard button.act')[n - 1]; if (b) { e.preventDefault(); b.click(); } return; }
      if (k === 'enter') { const b = document.querySelector('.screen-explore .popcard button.primary'); if (b) { e.preventDefault(); b.click(); } }
    });
  }

  // A window that changes shape (a phone turned, a resized browser) gets a view to match.
  if (typeof window !== 'undefined' && window.addEventListener && !UI._exploreResize) {
    UI._exploreResize = true;
    let t = null;
    window.addEventListener('resize', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const game = UI.Game;
        if (!game || (game.screen !== 'explore' && game.screen !== 'battle') || !game.ui.mv || UI.wideView) return;
        const vs = viewShape();
        if (game.ui.mvShape === vs.cols + 'x' + vs.rows) return;
        game.ui.mv.destroy(); game.ui.mv = null;
        game.render();
      }, 150);
    });
  }

  UI.ExploreActions = { TRAIL, step, walkTo, interact, search, viewShape, press, toggleAuto };
})(globalThis.BBB);
