/*
 * Battle: the same top-down map you were walking, with the fighters on it. The map stays in view the whole
 * time. Beside it (under it on a narrow screen) the command pane declares the active character's actions, with the
 * fight's log, scrollable, under the pane; sheets and explanations
 * are pop-ups. The engine, and the turn commands, are
 * the rules layer's (src/ui/views/battle.js exports the command panel; this file is the screen around it).
 */
(function (G) {
  'use strict';
  const UI = G.UI;
  const { h, toast, ibtn, icon } = UI;
  const C = G.Character;
  const Combat = G.Combat;
  const World = G.World;
  const Battle = G.Battle;
  const Sprites = UI.Sprites;
  const P = () => UI.Views.battleParts;

  function battleApp(game) {
    const w = game.world;
    if (game.ui.battleApp && game.ui.battleApp.world === w) {
      game.ui.battleApp.state = Battle.table(w);
      return game.ui.battleApp;
    }
    const app = {
      world: w,
      state: Battle.table(w),
      ui: {},
      save: () => {},   // the battle view's own saves: the game saves at a rest or a new place instead
      render: () => game.render(),
      go: (tab, id) => { if (id) game.openOverlay('sheet', { id }); },
      removeCharacter: () => {},
      hooks: {
        autoStart: true,
        over: () => null,
        sheet: (id) => game.openOverlay('sheet', { id }),
        react: (req, enc, chars) => askOnMap(game, req, enc, chars),
        // At the start and each beat: groups the fight comes near join (Battle.reinforce), and a party no foe can come
        // at has got away (the fight stops, phase 'away').
        onBeat: Battle.onBeat(w, { away: true }),
        paused: () => !!game.overlay,
        motion: (ids) => (game.ui.mv && game.ui.mv.motion ? game.ui.mv.motion(ids) : 0),
      },
    };
    game.ui.battleApp = app;
    return app;
  }

  // A reaction asked of one of the party: a card over the map; the fight waits for the answer.
  function askOnMap(game, req, enc, chars) {
    return new Promise((resolve) => {
      game.ui.reacting = { req, model: P().reactionModel(game.ui.battleApp, req, enc, chars), resolve };
      game.render();
    });
  }

  function answer(game, value) {
    const r = game.ui.reacting;
    if (!r) return;
    game.ui.reacting = null;
    r.resolve(value);
    game.render();
  }

  function reactionCard(game) {
    const r = game.ui.reacting;
    const m = r.model;
    // The card: who strikes whom (and how, on hover), each choice with its ticks (and a defence's odds), and how far
    // ahead on the clock the hero already is.
    const tip = `${m.sub}. A reaction's ticks go on your clock: your next action comes that much later. More than ${G.CONFIG.clock.overreach} ticks ahead, you can't react at all.`;
    return h('section', { class: 'popcard react' },
      h('div', { class: 'react-head', 'data-hint': tip }, h('h3', null, m.from), h('span', { class: 'ap-pill num' }, `+${m.ahead}`), h('span', { class: 'to' }, m.to)),
      h('div', { class: 'react-list' },
        m.choices.map((c, i) => h('button', { class: 'act', 'data-hint': c.hint || null, onclick: () => answer(game, c.value) }, h('kbd', null, String(i + 1)), h('span', { class: 'nm' }, c.label), h('span', { class: 'num odds' }, c.odds || ''), h('span', { class: 'num' }, c.cost))),
        h('button', { class: 'act none', onclick: () => answer(game, null) }, h('kbd', null, 'Esc'), h('span', { class: 'nm' }, m.none.label), h('span', null, ''), h('span', null, ''))));
  }

  // At a beat, a party no foe can come at has got away (Battle.onBeat stops the fight: phase 'away').
  function getAway(game, enc) {
    const w = game.world;
    if (enc.phase !== 'away') return false;
    game.ui.finalLog = enc.log.slice(-12);
    const res = Battle.getAway(w);
    for (const l of res.lines) World.logLine(w, l, 'fight');
    game.ui.result = res;
    return true;
  }

  // ---- The scene -----------------------------------------------------------------------------------------------
  // `bs` is what the last render knew: the encounter, the characters, the command being built and what the map highlights.
  const INTENT = {
    strike: { color: '#ff6b5e', icon: 'sword' }, spell: { color: '#c79bff', icon: 'star' }, maneuver: { color: '#ffb35c', icon: 'hand' },
    other: { color: '#8fe3a8', icon: 'hand' }, guard: { color: '#8ab4ff', icon: 'shield' }, move: { color: '#7fdcff' }, far: { color: '#d9b055' },
  };
  const SELF_ICON = { standUp: 'up', bandage: 'heart', drink: 'heart', cauterize: 'heart', drawSidearm: 'hand', pickUp: 'hand', drop: 'hand', vanish: 'eye', feign: 'eye', rally: 'up', command: 'up', rouse: 'heart' };
  // The battlefield view's size in squares: the window's, as the explore view's is (rules.yaml game.view, via
  // UI.ExploreActions.viewShape); without a window (tests), rules.yaml game.arena's 15 × 10.
  // The pane takes 330 px beside the map and the timeline a row above it; below 1000 px (css) the pane sits under
  // the map, which then keeps the top half of the screen.
  const VIEW = () => {
    const wide = typeof window !== 'undefined' && window.innerWidth > 1000;
    const vs = UI.ExploreActions && UI.ExploreActions.viewShape ? UI.ExploreActions.viewShape(wide ? { w: 342, h: 56 } : { w: 0, h: Math.round(((typeof window !== 'undefined' && window.innerHeight) || 0) * 0.5) + 60 }) : null;
    return vs ? { w: vs.cols, h: vs.rows } : G.CONFIG.game.arena || { w: 15, h: 10 };
  };
  // The camera (the user, 2026-12-18): it stays where the player puts it. By default it is centred on the player's own
  // hero (Battle.lead; in turn mode the hero who acts, or last did) and moves only with that hero; the pad or the arrow keys fix it at a square (game.ui.camAt,
  // arena squares), where it stays, whoever acts, until ◎ (C) sends it back to the hero. A new fight starts centred.
  const PAN_STEP = 3;
  function panBy(game, dx, dy) {
    const bs = game.ui.bs;
    const a = bs && bs.arena;
    const at = game.ui.camAt || (bs && bs.focus) || { x: 0, y: 0 };
    const W = a ? a.w : 15, H = a ? a.h : 10;
    game.ui.camAt = { x: Math.max(0, Math.min(W - 1, at.x + dx)), y: Math.max(0, Math.min(H - 1, at.y + dy)) };
    game.render();
  }
  function recentre(game) {
    game.ui.camAt = null;
    game.render();
  }
  function panPad(game) {
    const moved = !!game.ui.camAt;
    const b = (label, aria, dx, dy, cls) => h('button', { class: 'pan-btn ' + (cls || ''), type: 'button', 'aria-label': aria, title: aria, onclick: () => (dx || dy ? panBy(game, dx, dy) : recentre(game)) }, label);
    return h('div', { class: 'pan-pad' + (moved ? ' off' : ''), role: 'group', 'aria-label': 'Move the view', ontouchend: UI.Bits.padTap },
      b('▲', 'Pan the view up (arrow key)', 0, -PAN_STEP, 'n'), b('◀', 'Pan the view left', -PAN_STEP, 0, 'w'),
      b('◎', 'Back to your hero (C)', 0, 0, 'c'), b('▶', 'Pan the view right', PAN_STEP, 0, 'e'), b('▼', 'Pan the view down', 0, PAN_STEP, 's'));
  }
  const isSpell = (e) => !!(e && e.option && e.option.spell);
  const ranged = (e) => !!(e && e.option && (e.option.maxRange || 1) > 1.5);

  function scene(game) {
    const bs = game.ui.bs;
    const w = game.world;
    const { enc, chars, map, arena } = bs;
    const ox = arena ? arena.ox : 0, oy = arena ? arena.oy : 0;
    const g = arena ? G.Explore.grid(arena.place) : null;
    const open = (x, y) => ({ kind: x >= 0 && y >= 0 && x < enc.grid.w && y < enc.grid.h ? 'floor' : 'rock', st: {} });
    // On the whole map the camera stays on the player's hero, or where the player has fixed it (panBy); a window is
    // shown whole.
    const whole = arena && (arena.w > VIEW().w || arena.h > VIEW().h);
    const ms = whole ? World.mapState(w, arena.place) : null;
    // A foe none of the party's standing fighters can see (the dark, Combat.litAt; Vanish) is not drawn.
    const eyes = enc.ids.filter((id) => chars[id] && chars[id].side === 'party' && C.isActive(chars[id]) && enc.pos[id]);
    const hidden = (id) => chars[id] && chars[id].side !== 'party' && eyes.length > 0 && eyes.every((e) => Combat.unseenBy(enc, chars, chars[id], chars[e]));
    const lead = Battle.turnMode(w) ? game.ui.turnHero : Battle.lead(w);
    const heroId = lead && chars[lead] && C.isActive(chars[lead]) && enc.pos[lead] ? lead
      : enc.ids.find((id) => chars[id] && chars[id].side === 'party' && C.isActive(chars[id]) && enc.pos[id]);
    const home = heroId && enc.pos[heroId] ? enc.pos[heroId] : { x: 0, y: 0 };
    bs.focus = { x: home.x, y: home.y };
    const focus = game.ui.camAt || home;
    // On the whole map the party sees what its fighters see from where they stand now, after every move, not only at
    // the start of a round (Battle.reinforce); looked again only when one of them has moved.
    const partyAt = whole ? enc.ids.filter((id) => chars[id] && chars[id].side === 'party' && C.isActive(chars[id]) && enc.pos[id]) : [];
    if (whole && arena.place === w.place) {
      // Only for a fighter who has moved since last looked (sight is costly where the light reaches far).
      const seenAt = bs.seenAt || (bs.seenAt = {});
      for (const id of partyAt) {
        const k = enc.pos[id].x + ',' + enc.pos[id].y;
        if (seenAt[id] !== k) { seenAt[id] = k; G.Explore.markSeen(w, { x: enc.pos[id].x + ox, y: enc.pos[id].y + oy }); }
      }
    }
    const mine = {};
    for (const id of enc.ids) if (chars[id] && chars[id].side === 'party' && enc.pos[id]) mine[(enc.pos[id].x + ox) + ',' + (enc.pos[id].y + oy)] = 1;
    const sc = {
      w: g ? g.w : enc.grid.w, h: g ? g.h : enc.grid.h,
      origin: whole ? null : { x: ox, y: oy },
      cam: whole ? { x: focus.x + ox, y: focus.y + oy } : null,
      // A square is shown once the party has seen it, or while one of the party stands on it; a foe in the dark is not.
      seen: whole ? (x, y) => !!ms.seen[x + ',' + y] || !!mine[x + ',' + y] : null,
      tileset: arena ? ((G.Content.world.places[arena.place] || {}).look || {}).tileset : null,
      tileKey: arena ? G.Explore.tileKey(w, arena.place) : null,
      cell: g ? (x, y) => G.Explore.peek(w, x, y) : open,
      actors: [], marks: [], lines: [], reticles: [], badges: [],
      describe: (x, y) => {
        const id = occupant(enc, chars, x - ox, y - oy);
        if (!id || (sc.seen && !sc.seen(x, y)) || hidden(id)) return '';
        const c = chars[id];
        const e = bs.sync && bs.sync.entry;
        const t = e && e.targets ? e.targets.find((q) => q.id === id) : null;
        const prev = t && bs.map ? P().blowPreview(enc, chars, { decl: e.kind === 'strike' && !isSpell(e) ? { actor: bs.map.actor, target: id, type: 'strike', option: e.option } : {} }) : null;
        return `${c.name}${C.isActive(c) ? '' : c.status.dead ? ' (dead)' : ' (down)'}\nStamina ${c.stamina}/${C.maxStamina(c)}${t ? ` · ${t.distance} sq${t.inReach ? '' : t.tooClose ? ', too close' : t.blockedBy ? `, the ${t.blockedBy.toLowerCase()} is in the way` : ', out of reach'}` : ''}${prev ? `\n${prev.text}` : ''}`;
      },
    };
    const at = (p) => ({ x: p.x + ox, y: p.y + oy });
    const entry = bs.sync && bs.sync.entry;
    const cmd = bs.app && P().bui(bs.app).cmd;
    const actor = map && map.actor;
    const live = enc.ids.filter((id) => chars[id] && enc.pos[id]);
    for (const id of live) {
      const c = chars[id];
      const p = enc.pos[id];
      if ((whole && c.side !== 'party' && !sc.seen(p.x + ox, p.y + oy)) || hidden(id)) continue;
      const L = Sprites.look(c);
      const foesOf = live.filter((o) => (chars[o].side === 'party') !== (c.side === 'party') && C.isActive(chars[o]));
      let near = null, nd = 99;
      for (const o of foesOf) { const d = Math.abs(enc.pos[o].x - p.x) + Math.abs(enc.pos[o].y - p.y); if (d < nd) { nd = d; near = enc.pos[o]; } }
      const down = !C.isActive(c);
      // The active character wears a gold ring; someone the chosen action could be aimed at, a faint one.
      // (Friends only count for actions meant for friends: an attack can hit an ally, but rings on the party would be noise.)
      const forFriends = entry && (entry.kind === 'other' || (isSpell(entry) && entry.option.target === 'ally'));
      const candidate = map && map.targets[id] && !(cmd && cmd.target === id) && (forFriends || (actor && chars[actor] && chars[actor].side !== c.side));
      sc.actors.push({
        id, x: p.x + ox, y: p.y + oy, kind: L.kind, tint: L.tint, size: L.size, art: L.art, artTint: L.artTint, artScale: L.artScale, artSize: L.artSize, tag: c.side === 'party' ? 'party' : 'enemy',
        flip: near ? near.x < p.x : c.side !== 'party', face: near ? { x: near.x + ox, y: near.y + oy } : null, down, alpha: c.status.dead ? 0.6 : down ? 0.8 : 1, speed: 9, phase: id.length, fight: true,
        bar: C.maxStamina(c) ? c.stamina / C.maxStamina(c) : 0,
        // Wounds at a glance: boxes filled, a red bar under the stamina bar; knocked down, the figure lies on the ground.
        hurt: C.boxes(c) ? Math.min(1, C.woundLoad(c) / C.boxes(c)) : 0, prone: !down && !!c.status.prone,
        ring: id === actor ? 'rgba(255,224,130,0.95)' : candidate ? 'rgba(255,110,95,0.4)' : null,
        // A dying body's clock (wounds.mortal), on the map: beats left.
        label: C.isDying(c) && c.status.dying != null && !c.hero ? `✝${c.status.dying}` : null,
      });
    }
    // Groups and people on the map who are not (yet) in the fight stand where they are.
    const B = w.battle;
    if (arena && B && UI.ExploreBodies && arena.place === w.place) {
      const skip = {};
      if (B.ctx && B.ctx.x != null) skip[B.ctx.x + ',' + B.ctx.y] = 1;
      for (const j of B.joined || []) skip[j.x + ',' + j.y] = 1;
      const all = sc.actors.length;
      UI.ExploreBodies(game, sc, { x: focus.x + ox, y: focus.y + oy }, skip);
      // Only inside the field (a window shows none beyond its edge).
      sc.actors = sc.actors.filter((a, i) => i < all || (a.x >= ox - 0.5 && a.y >= oy - 0.5 && a.x < ox + arena.w && a.y < oy + arena.h));
    }
    if (map) {
      for (const k of Object.keys(map.ground)) {
        const [x, y] = k.split(',').map(Number);
        // The map's own ground (lava, water, bars) is drawn by the tiles; a fire burning on a square is a flame.
        const list = map.ground[k].filter((t) => t.f.kind !== 'dungeonWall' && !(G.CONFIG.terrain[t.f.kind] || {}).permanent && !(t.f.kind === 'trap' && t.f.sprung));
        if (!list.length) continue;
        if (list.some((t) => t.f.kind === 'fireWall' || t.f.kind === 'hot')) { (sc.flames = sc.flames || []).push({ x: x + ox, y: y + oy }); continue; }
        sc.marks.push({ x: x + ox, y: y + oy, type: list.some((t) => /fire|hot|storm/i.test(t.f.kind)) ? 'target' : 'cast', text: P().TILE_GLYPH[list[list.length - 1].f.kind] || '·' });
      }
    }
    // A move not yet made: a faint ghost of each mover at the end of the move.
    for (const d of enc.decls) {
      if (d.type !== 'move' || d.done || !chars[d.actor] || chars[d.actor].side !== 'party' || !d.to) continue;
      const L = Sprites.look(chars[d.actor]);
      sc.actors.push({ id: 'ghost-' + d.actor + '-' + d.to.x + ',' + d.to.y, x: d.to.x + ox, y: d.to.y + oy, kind: L.kind, tint: L.tint, size: L.size, art: L.art, artTint: L.artTint, artScale: L.artScale, artSize: L.artSize, alpha: 0.28, speed: 30 });
    }
    // A reaction being asked: the blow's line and the one it threatens.
    const rq = game.ui.reacting && game.ui.reacting.req;
    if (rq) {
      const from = rq.kind === 'defend' || rq.kind === 'cover' ? rq.attacker : rq.actor, to = rq.kind === 'defend' ? rq.actor : rq.target;
      if (enc.pos[from] && enc.pos[to]) {
        sc.lines.push({ pts: [at(enc.pos[from]), at(enc.pos[to])], color: rq.kind === 'defend' ? INTENT.strike.color : INTENT.guard.color, style: 'solid', alpha: 0.9 });
        sc.reticles.push({ x: enc.pos[to].x + ox, y: enc.pos[to].y + oy, color: rq.kind === 'defend' ? INTENT.strike.color : INTENT.guard.color, strong: true });
        sc.badges.push({ id: rq.actor, icon: rq.kind === 'opportunity' ? 'sword' : 'shield', color: INTENT.guard.color });
      }
    }
    if (!map || !actor || !cmd) return sc;
    const me = enc.pos[actor];
    const hv = game.ui.mv && game.ui.mv.hover ? { x: game.ui.mv.hover.x - ox, y: game.ui.mv.hover.y - oy } : null;
    const hk = hv ? hv.x + ',' + hv.y : null;
    // Where the one acting can move, whatever action is chosen (unless a spell is being aimed at a square): a faint
    // wash, its AP over the square hovered or picked. Hovering draws the route; a first click puts a silhouette there.
    if (map.reach && !(entry && entry.square)) {
      for (const k of Object.keys(map.reach)) {
        const [x, y] = k.split(',').map(Number);
        const pick = cmd.moveTo && cmd.moveTo.x === x && cmd.moveTo.y === y;
        sc.marks.push({ x: x + ox, y: y + oy, type: map.late(map.reach[k]) ? 'reachLate' : 'reach', text: pick || k === hk ? String(map.reach[k]) : null });
      }
      const hoverMove = hv && map.reach[hk] != null && !occupant(enc, chars, hv.x, hv.y) ? hv : null;
      const dest = cmd.moveTo || hoverMove;
      if (dest) {
        const strong = !!cmd.moveTo;
        if (strong) {
          const L = Sprites.look(chars[actor]);
          sc.actors.push({ id: 'phantom', x: dest.x + ox, y: dest.y + oy, kind: L.kind, tint: L.tint, size: L.size, art: L.art, artTint: L.artTint, artScale: L.artScale, artSize: L.artSize, alpha: 0.55, flip: dest.x < me.x, speed: 16 });
          sc.reticles.push({ x: dest.x + ox, y: dest.y + oy, color: INTENT.move.color, strong: true });
        }
        const route = G.Terrain && enc.tiles && Object.keys(enc.tiles).length ? G.Terrain.path(enc, me, dest, chars[actor], Combat.foeSquares(enc, chars, chars[actor])) : [dest];
        sc.lines.push({ pts: [at(me)].concat(route.map(at)), color: map.late(map.reach[dest.x + ',' + dest.y]) ? INTENT.far.color : INTENT.move.color, style: 'dots', alpha: strong ? 0.95 : 0.4 });
      }
      // The camera takes in the move's reach (F18): the least shift off the hero that shows all of it, or, too big to
      // show, the square picked. Not the square hovered (the view would slide under the pointer). Not when panned.
      if (sc.cam && !game.ui.camAt && game.ui.mv) {
        const keys = Object.keys(map.reach).map((k) => k.split(',').map(Number)).concat([[me.x, me.y]]);
        // A camera on square c shows c + 0.5 ± n/2 (MapView): the range of c that shows lo..hi, else pick a square in.
        const fit = (c, lo, hi, n, pick) => {
          const a = Math.ceil(hi + 0.5 - n / 2), b = Math.floor(lo + n / 2 - 0.5);
          if (a <= b) return Math.min(Math.max(c, a), b);
          return pick == null ? c : Math.min(Math.max(c, Math.ceil(pick + 1.5 - n / 2)), Math.floor(pick + n / 2 - 1.5));
        };
        const xs = keys.map((k) => k[0]), ys = keys.map((k) => k[1]), mv = cmd.moveTo;
        sc.cam = { x: fit(me.x, Math.min(...xs), Math.max(...xs), game.ui.mv.cols, mv && mv.x) + ox, y: fit(me.y, Math.min(...ys), Math.max(...ys), game.ui.mv.rows, mv && mv.y) + oy };
      }
    }
    if (!entry) return sc;
    // Committed actions still in their lead (anyone's: the timeline is in plain sight), faintly: lines to their targets.
    for (const p of enc.pending || []) {
      const d = p.decl;
      if (!d.target || !enc.pos[d.target] || !enc.pos[d.actor]) continue;
      sc.lines.push({ pts: [at(enc.pos[d.actor]), at(enc.pos[d.target])], color: d.option && d.option.spell ? INTENT.spell.color : INTENT.strike.color, style: 'dash', alpha: 0.45 });
    }
    // The choice being made now.
    if (entry.square && map.castable) {
      for (const k of Object.keys(map.castable)) { const [x, y] = k.split(',').map(Number); sc.marks.push({ x: x + ox, y: y + oy, type: 'reach' }); }
      const aim = cmd.castAt || (hv && map.castable[hk] ? hv : null);
      if (aim) {
        const r = (entry.option.spell && entry.option.spell.radius) || 0;
        for (let y = aim.y - r; y <= aim.y + r; y++) for (let x = aim.x - r; x <= aim.x + r; x++) if (x >= 0 && y >= 0 && x < enc.grid.w && y < enc.grid.h && Combat.dist(aim, { x, y }) <= r) sc.marks.push({ x: x + ox, y: y + oy, type: 'area' });
        sc.lines.push({ pts: [at(me), at(aim)], color: INTENT.spell.color, style: 'dash', alpha: cmd.castAt ? 0.9 : 0.45 });
        sc.reticles.push({ x: aim.x + ox, y: aim.y + oy, color: INTENT.spell.color, strong: !!cmd.castAt });
      }
    } else if (entry.targets) {
      const look = isSpell(entry) ? INTENT.spell : entry.kind === 'maneuver' ? INTENT.maneuver : entry.kind === 'other' ? INTENT.other : INTENT.strike;
      const aimAt = (id, strong) => {
        const t = entry.targets.find((q) => q.id === id);
        if (!t || !enc.pos[id]) return;
        const col = t.inReach ? look.color : INTENT.far.color;
        // Blocked: the line runs only as far as the wall.
        const lc = !t.inReach && G.Terrain && enc.tiles && t.distance >= 2 ? G.Terrain.lineCheck(enc, me, enc.pos[id], ranged(entry) || isSpell(entry) ? 'missile' : 'melee') : null;
        sc.lines.push({ pts: [at(me), at(lc && lc.blocked ? lc.at : enc.pos[id])], color: col, style: ranged(entry) || isSpell(entry) ? 'dash' : 'solid', alpha: strong ? 0.85 : 0.35 });
        sc.reticles.push({ x: enc.pos[id].x + ox, y: enc.pos[id].y + oy, color: col, strong });
        if (strong) sc.badges.push({ id, icon: look.icon, color: col });
      };
      if (cmd.target) aimAt(cmd.target, true);
      const hoverId = hv ? occupant(enc, chars, hv.x, hv.y) || occupant(enc, chars, hv.x, hv.y + 1) : null;
      if (hoverId && hoverId !== cmd.target) aimAt(hoverId, false);
    } else if (entry.kind === 'guard' || entry.kind === 'ready') {
      sc.badges.push({ id: actor, icon: entry.kind === 'ready' ? 'sword' : 'shield', color: INTENT.guard.color });
      if (cmd.vs && enc.pos[cmd.vs]) sc.lines.push({ pts: [at(me), at(enc.pos[cmd.vs])], color: INTENT.guard.color, style: 'dash', alpha: 0.5 });
    } else {
      sc.badges.push({ id: actor, icon: SELF_ICON[entry.type] || 'dots', color: INTENT.other.color });
    }
    return sc;
  }

  function occupant(enc, chars, x, y) {
    let best = null;
    for (const id of enc.ids) {
      const p = enc.pos[id];
      if (!p || p.x !== x || p.y !== y) continue;
      if (!best || (C.isActive(chars[id]) && !C.isActive(chars[best]))) best = id;
    }
    return best;
  }

  // Clicking the map builds the command: a first click chooses (a target, a square to cast at or move to), a second
  // click on the same thing commits it. A figure that is not a target opens its sheet.
  function onCell(game, x, y) {
    const bs = game.ui.bs;
    if (!bs || game.overlay || game.ui.result) return;
    const ox = bs.arena ? bs.arena.ox : 0, oy = bs.arena ? bs.arena.oy : 0;
    const ax = x - ox, ay = y - oy;
    if (ax < 0 || ay < 0 || ax >= bs.enc.grid.w || ay >= bs.enc.grid.h) return;
    const m = bs.map, key = ax + ',' + ay;
    let id = occupant(bs.enc, bs.chars, ax, ay);
    const marked = m && ((m.reach && m.reach[key] != null) || (m.castable && m.castable[key]));
    if (!id && !marked) id = occupant(bs.enc, bs.chars, ax, ay + 1); // a click on a figure's head
    const entry = bs.sync && bs.sync.entry;
    const cmd = bs.app && P().bui(bs.app).cmd;
    const actor = m && m.actor;
    const same = (p) => p && p.x === ax && p.y === ay;
    if (cmd && actor) {
      if (entry && entry.square && m.castable && m.castable[key]) {
        if (same(cmd.castAt)) P().declare(bs.app, bs.enc, { actor, type: 'cast', option: entry.option, at: { x: ax, y: ay } });
        else { cmd.castAt = { x: ax, y: ay }; game.render(); }
        return;
      }
      if (entry && entry.targets && id && entry.targets.some((t) => t.id === id)) {
        if (cmd.target === id) { const t = entry.targets.find((x) => x.id === id); if (entry.affordable || (t && !t.inReach && !t.unseen && t.distance != null)) P().declareEntry(bs.app, bs.enc, actor, entry, cmd); else toast(entry.why || 'Not possible now'); }
        else { cmd.target = id; cmd.moveTo = null; game.render(); }
        return;
      }
      if (!(entry && entry.square) && m.reach && m.reach[key] != null) {
        if (same(cmd.moveTo)) P().declareMove(bs.app, bs.enc, actor, { x: ax, y: ay }, cmd, () => game.render());
        else { cmd.moveTo = { x: ax, y: ay }; cmd.hazardOk = null; game.render(); }
        return;
      }
      if (!id && (cmd.moveTo || cmd.castAt)) { cmd.moveTo = null; cmd.castAt = null; game.render(); return; }
    }
    if (id) game.openOverlay('sheet', { id });
  }

  // ---- What happened when a pass resolved: lunges, bolts and numbers over the figures -----------------------------
  // Declarations aimed at someone, which get a lunge or a bolt when they land.
  const AIMED = ['strike', 'cast', 'trip', 'disarm', 'shove', 'clinch', 'grapple', 'pin', 'throw', 'bait', 'demoralize', 'nameWeakness'];
  const DEFEND = { blocks: 'Blocked', parries: 'Parried', dodges: 'Dodged', slips: 'Dodged', catches: 'Caught', deflects: 'Deflected' };

  function snapshot(enc, chars) {
    const s = { enc, log: enc.log.length, done: new Set(enc.decls.filter((d) => d.done)), st: {}, dmg: {}, down: {}, dead: {}, load: {}, bleed: {} };
    for (const id of enc.ids) {
      const c = chars[id];
      if (!c) continue;
      s.st[id] = c.stamina; s.dmg[id] = C.wounds(c).length; s.down[id] = !C.isActive(c); s.dead[id] = !!c.status.dead;
      s.load[id] = C.woundLoad(c); s.bleed[id] = C.bleeding(c);
    }
    return s;
  }

  function effects(game, enc, chars) {
    const prev = game.ui.snap;
    const now = snapshot(enc, chars);
    game.ui.snap = now;
    const mv = game.ui.mv;
    if (!mv || !mv.popup || !prev || prev.enc !== enc) return;
    const delay = {}; // when each struck figure's numbers should appear, so a pass plays out in order
    let i = 0;
    const struck = new Set();
    // Whoever a friend's action was aimed at this pass (a spell, a potion, a bandage): their gains are shown as healing.
    const healed = new Set();
    for (const d of enc.decls) if (d.done && !prev.done.has(d) && d.target && chars[d.target] && chars[d.actor] && chars[d.target].side === chars[d.actor].side) healed.add(d.target);
    for (const d of enc.decls) {
      // An area spell: a burst over the square it was aimed at.
      if (d.done && !prev.done.has(d) && d.type === 'cast' && d.at && !d.target && d.option && mv.burst) {
        const ox = game.ui.bs.arena ? game.ui.bs.arena.ox : 0, oy = game.ui.bs.arena ? game.ui.bs.arena.oy : 0;
        mv.burst(d.at.x + ox, d.at.y + oy, (d.option.spell && d.option.spell.elem) || 'force', i++ * 260);
        continue;
      }
      if (!d.done || prev.done.has(d) || !d.target || !enc.pos[d.actor] || !enc.pos[d.target] || !AIMED.includes(d.type)) continue;
      const t0 = i++ * 260;
      const a = enc.pos[d.actor], b = enc.pos[d.target], ox = game.ui.bs.arena ? game.ui.bs.arena.ox : 0, oy = game.ui.bs.arena ? game.ui.bs.arena.oy : 0;
      // A spell flies; a shot plays the shooter's strike and then the arrow flies (released halfway through, quicker
      // than a spell, longer the farther); everything else, a reach weapon's thrust too, is a blow with a lunge.
      const o = d.option || {}, dist = Combat.dist(a, b);
      // A wall in the way: the bolt or arrow stops against it.
      const lc = (o.spell || o.ranged) && dist >= 2 && G.Terrain && enc.tiles ? G.Terrain.lineCheck(enc, a, b, 'missile') : null;
      const stop = lc && lc.blocked ? { x: lc.at.x + ox, y: lc.at.y + oy } : null;
      let land = t0 + 140;
      if (o.spell) { mv.bolt(d.actor, d.target, '#d7b4ff', t0, o.spell.elem || o.spell.element || 'force', { stop }); land = t0 + 200; }
      else if (o.ranged) {
        const dur = Math.max(160, (stop ? Combat.dist(a, lc.at) : dist) * 45);
        mv.lunge(d.actor, b.x + ox, b.y + oy, t0, true);
        mv.bolt(d.actor, d.target, '#ffe9a0', t0 + 200, null, { shape: o.natural ? null : 'arrow', dur, stop });
        land = t0 + 200 + dur;
      } else mv.lunge(d.actor, b.x + ox, b.y + oy, t0, false, o.motion === 'thrust' ? 'thrust' : 'attack');
      if (delay[d.target] == null) delay[d.target] = land;
      struck.add(d.target);
    }
    const last = i * 260;
    // Defences and misses, from the log lines written since last time.
    const names = enc.ids.filter((id) => chars[id]).map((id) => [chars[id].name, id]).sort((p, q) => q[0].length - p[0].length);
    const who = (text) => { const hit = names.find(([n]) => text.startsWith(n + ' ') || text.startsWith(n + "'")); return hit ? hit[1] : null; };
    for (const l of enc.log.slice(prev.log)) {
      const id = who(l.text);
      if (!id) continue;
      if (l.cls === 'defend') { const verb = (l.text.slice(chars[id].name.length + 1).split(' ')[0] || ''); if (DEFEND[verb]) mv.popup(id, /shield shatters|Powerful blow breaks it|shield breaks|destroyed/.test(l.text) ? 'Shield broken' : DEFEND[verb], '#9fd1ff', delay[id] != null ? delay[id] : last); }
      else if (l.cls === 'fizzle' && /astray|illusion/.test(l.text)) mv.popup(id, 'Miss', '#cfd6da', last);
    }
    // Numbers: stamina for those struck, wounds and falls for anyone.
    for (const id of enc.ids) {
      if (!chars[id] || prev.st[id] == null) continue;
      const t = delay[id] != null ? delay[id] : last;
      const lost = prev.st[id] - chars[id].stamina;
      if (struck.has(id) && lost > 0) { mv.popup(id, '−' + lost, '#ffd166', t); mv.shudder(id, t); if (mv.hurt) mv.hurt(id, t); }
      // A new wound: its place and severity ("Arms 2").
      const names = (G.CONFIG.locations && G.CONFIG.locations.names) || {};
      for (const w of C.wounds(chars[id]).slice(prev.dmg[id] || 0)) {
        if (!(w.sev > 0)) continue;
        mv.popup(id, `${names[w.place] || w.place} ${w.sev}`, '#ff6b6b', t + 260); mv.shudder(id, t); if (mv.hurt) mv.hurt(id, t, true);
      }
      // Healing (the user, 2026-12-15: it did not register): wounds mended, bleeding bound, stamina given by a friend's
      // action, each a green number and a green glow.
      if (healed.has(id)) {
        const mended = (prev.load[id] || 0) - C.woundLoad(chars[id]), gain = chars[id].stamina - prev.st[id];
        const bound = (prev.bleed[id] || 0) > 0 && !C.bleeding(chars[id]);
        const what = [mended > 0 ? `Mended ${mended}` : null, bound ? 'Bound' : null, gain > 0 ? '+' + gain : null].filter(Boolean);
        if (what.length) { mv.popup(id, what.join(' '), '#7dff9a', t); if (mv.hurt) mv.hurt(id, t, true, '#2aff6a'); }
      }
      if (chars[id].status.dead && !prev.dead[id]) mv.popup(id, 'Dead', '#ff4d4d', t + 520);
      else if (!C.isActive(chars[id]) && !prev.down[id]) mv.popup(id, 'Down', '#c8c8c8', t + 520);
    }
  }

  // ---- Pieces around the map ----------------------------------------------------------------------------------
  // The timeline (step F), in place of an initiative bar: everyone in the order their clocks come up, with how many
  // ticks from now; a committed action shown with when it lands (an icon, "lands +N"); a waiting fighter marked.
  // Identical foes (the same kind, side and state, ready within a few ticks of each other) share one marker with a
  // count, so ten goblins are not ten chips. The beat is marked where it falls. Each marker opens the sheet.
  function timeline(game, app, enc) {
    const chars = app.state.characters;
    const actor = Combat.currentActor(enc);
    const ids = Combat.byClock(enc, chars, enc.ids).filter((id) => chars[id] && !chars[id].status.dead);
    const kind = (c) => c.monster || c.template || c.name.replace(/\s+\d+$/, '');
    const items = [];
    for (const id of ids) {
      const c = chars[id];
      const ahead = Combat.ahead(enc, id);
      const d = enc.committed && enc.committed[id];
      const up = C.isActive(c);
      const prev = items[items.length - 1];
      const same = prev && !prev.mine && c.side !== 'party' && prev.side === c.side && prev.kind === kind(c) && prev.up === up && !d && !prev.d && Math.abs(prev.ahead - ahead) <= 3 && id !== actor && prev.ids[0] !== actor;
      if (same) { prev.ids.push(id); continue; }
      items.push({ ids: [id], side: c.side, mine: c.side === 'party', kind: kind(c), up, ahead, d });
    }
    const beatAt = enc.nextBeat - enc.now;
    let beatShown = false;
    const out = [];
    for (const it of items) {
      if (!beatShown && it.ahead >= beatAt) { out.push(h('span', { class: 'tl-beat', title: `The beat at tick ${enc.nextBeat}: bleeding, breath, conditions` }, `beat +${beatAt}`)); beatShown = true; }
      const id = it.ids[0], c = chars[id];
      const max = C.maxStamina(c);
      const wounds = P().woundText(c);
      const state = P().downText(enc, c);
      const waits = enc.waits && enc.waits[id];
      const lands = it.d ? it.d.lands - enc.now : null;
      const what = it.d ? Combat.describeAction(it.d) : null;
      const n = it.ids.length;
      out.push(h('button', { class: `init tl ${it.mine ? 'party' : 'enemy'} ${it.up ? '' : 'down'} ${id === actor ? 'current' : ''} ${it.d ? 'committed' : ''}`,
        title: `${n > 1 ? `${n} × ${c.name.replace(/\s+\d+$/, '')}` : c.name} · ${id === actor ? 'acts now' : `ready in ${it.ahead} ticks`}${it.ahead > G.CONFIG.clock.overreach ? ' (too far ahead to react)' : ''}${what ? ` · ${what} lands in ${lands}` : ''}${waits ? ' · waiting' : ''} · stamina ${c.stamina}/${max}${state ? ` · ${state}` : ''}${wounds ? ` · wounds ${wounds}` : ''}`,
        onclick: () => (it.mine && c.control !== 'auto' && up && n === 1 && Battle.aiRuns(app.state, c) ? takeOver(game, id) : game.openOverlay('sheet', { id })) },
      Sprites.portrait(c, 28), UI.bar(c.stamina, max),
      C.woundLoad(c) ? h('span', { class: 'tl-hurt', title: `Wounds ${C.woundLoad(c)}/${C.boxes(c)}` }, h('i', { style: { width: `${Math.min(100, Math.round(100 * C.woundLoad(c) / C.boxes(c)))}%` } })) : null,
      h('span', { class: 'init-ap num' }, (n > 1 ? `×${n} ` : '') + (id === actor ? 'now' : `+${it.ahead}`)),
      it.d ? h('span', { class: 'tl-lands num', title: `${what} lands in ${lands}` }, `in ${lands}`) : null,
      waits ? h('span', { class: 'tl-wait', title: 'Waiting' }, '…') : null,
      !it.up && !c.status.dead && C.collapsed(c) ? h('span', { class: 'init-up num' }, `up b${(Combat.comesRoundAt(enc, c) || 0) + 1}`) : null,
      C.isDying(c) && c.status.dying != null && !c.hero ? h('span', { class: 'init-up num', title: 'Dying: beats left to tend the mortal wound' }, `dying ${c.status.dying}`) : null));
    }
    if (!beatShown) out.push(h('span', { class: 'tl-beat', title: `The beat at tick ${enc.nextBeat}` }, `beat +${beatAt}`));
    return h('nav', { class: 'initbar timeline', 'aria-label': 'Timeline: who acts next' }, out);
  }

  // The fight's log, under the command pane: always scrollable, kept at the newest line unless you have scrolled up
  // to read back.
  function logPanel(game, enc) {
    const ui = game.ui;
    const lines = enc.log.slice(-200);
    const box = h('div', { class: 'battle-log', role: 'log', 'aria-label': 'Fight log', onscroll: (e) => { const b = e.target; ui.logUp = b.scrollTop + b.clientHeight < b.scrollHeight - 4; ui.logScroll = b.scrollTop; } },
      lines.length ? lines.map((l) => h('p', { class: 'l ' + (l.cls || '') }, l.text)) : h('p', { class: 'l' }, 'The fight is about to begin.'));
    const keep = ui.logUp ? ui.logScroll : null;
    setTimeout(() => { box.scrollTop = keep != null ? keep : box.scrollHeight; }, 0);
    return box;
  }

  function declaredPop(game, app, enc) {
    const chars = app.state.characters;
    const live = enc.decls.filter((d) => chars[d.actor] && d.type !== 'wait').slice(-30);
    if (!live.length) return null;
    const viewer = app.state.settings.gmView ? null : Combat.currentActor(enc);
    const openIt = !!game.ui.declOpen;
    return h('div', { class: 'declwrap' },
      ibtn('scroll', `The last ${live.length} actions`, () => { game.ui.declOpen = !openIt; game.render(); }, { on: openIt, text: String(live.length) }),
      openIt ? h('div', { class: 'declpop' }, live.map((d) => {
        const desc = viewer === null ? Combat.describeDecl(enc, chars, d, d.actor) : Combat.describeDecl(enc, chars, d, viewer);
        return h('div', { class: 'decl' + (desc.hidden ? ' hidden' : '') }, h('span', { class: 'p' }, d.reaction || d.opportunity ? '↺' : '•'), h('span', null, desc.text));
      })) : null);
  }

  // What the fight cost, one panel before the rest-and-mend choice: a row a hero with their state, stamina (and what the
  // fight took of it), weariness gained, the wounds that stay (new ones marked), where the blows landed, gear worn.
  function costPanel(rows) {
    const bar = (now, max) => UI.bar(now, max);
    return h('div', { class: 'cost-panel', role: 'table', 'aria-label': 'What the fight cost' },
      rows.map((r) => {
        const spent = Math.round(r.stamina.was - r.stamina.now);
        const weary = r.weary.now - r.weary.was;
        return h('div', { class: 'cost-row ' + r.state, role: 'row' },
          h('div', { class: 'cost-who' }, h('b', null, r.name), r.state !== 'standing' ? h('span', { class: 'chip bad' }, r.state) : null),
          h('div', { class: 'cost-st', title: `Stamina ${r.stamina.now} of ${r.stamina.max} (was ${r.stamina.was})${weary > 0 ? `; weariness +${weary}` : ''}` },
            bar(r.stamina.now, r.stamina.max), h('span', { class: 'small num' }, `${r.stamina.now}/${r.stamina.max}`, spent > 0 ? h('span', { class: 'muted' }, ` −${spent}`) : null,
              weary > 0 ? h('span', { class: 'weary', title: 'Weariness: the maximum falls until a long rest' }, ` · weary +${weary}`) : null)),
          h('div', { class: 'cost-wounds small' },
            r.wounds.length ? r.wounds.map((x) => h('span', { class: 'chip wound-chip num' + (x.fresh ? ' new' : ''), title: x.does || x.kind }, `${x.name} ${x.sev}${x.bleed ? ' · bleeding' : ''}`)) : h('span', { class: 'muted' }, 'unhurt'),
            r.where.length ? h('span', { class: 'muted', title: 'Where the wounds landed this fight (severity)' }, ' · hit: ' + r.where.map((x) => `${x.place.toLowerCase()} ${x.points}`).join(', ')) : null),
          r.gear.length ? h('div', { class: 'cost-gear small muted' }, r.gear.map((g) => h('span', { title: `${g.name}: ${g.now} of ${g.max} (was ${g.was})`, class: g.now <= 0 ? 'bad' : '' }, `${g.name} ${g.now}/${g.max}${g.was > g.now ? ` (−${g.was - g.now})` : ''}`))) : null);
      }));
  }

  function resultCard(game) {
    const res = game.ui.result;
    const w = game.world;
    const title = res.result === 'won' ? 'Victory' : res.result === 'fled' ? 'You got away' : res.result === 'lost' ? 'Defeat' : 'No one stands';
    const wiped = World.wiped(w);
    return h('section', { class: 'popcard result ' + res.result },
      h('div', { class: 'popcard-head' }, h('h2', { class: 'grow' }, title), game.ui.spec && game.ui.spec.name ? h('span', { class: 'label' }, game.ui.spec.name) : null),
      res.lines.length ? h('div', { class: 'stack tight' }, res.lines.map((l) => h('p', { class: 'small' }, l))) : null,
      res.summary && res.summary.length ? costPanel(res.summary) : null,
      res.loot && res.loot.length ? h('div', { class: 'stack tight' }, h('span', { class: 'label' }, 'Loot'), h('ul', { class: 'loot-list' }, UI.Bits.tally(res.loot).map((l) => h('li', null, UI.itemIcon(l), l)))) : null,
      h('div', { class: 'row' },
        wiped || !G.CONFIG.afterBattle
          ? h('button', { class: 'primary', onclick: () => (wiped ? game.go('gameover') : game.afterBattle()) }, 'Continue')
          : [
            h('button', { class: 'primary', title: `${G.CONFIG.afterBattle.minutes} minutes in the dungeon: stamina back to full (weariness stays until you camp), gear patched up`, onclick: () => { World.restAndRepair(w); game.save(); game.afterBattle(); } }, 'Rest and repair'),
            h('button', { title: 'Move on at once: no time passes, stamina stays where it is', onclick: () => game.afterBattle() }, 'Press on'),
          ],
        ibtn('pack', 'Pack', () => game.openOverlay('pack')),
        game.ui.finalLog ? ibtn('scroll', 'The last of it', () => game.openOverlay('text', { title: 'The last of it', text: game.ui.finalLog.map((l) => l.text).join('\n') })) : null));
  }

  // Turn mode: a banner across the map when a new beat begins or another fighter comes up to act. It is part of each render, so its animation is set
  // back by the time already gone and it simply stops being drawn once it has played.
  const BANNER_MS = 1100; // the CSS animation's length (pixel.css .turn-banner); AI_PACE.first in views/battle.js waits it out
  function turnBanner(game, enc, chars) {
    const id = (enc.phase === 'act' || enc.phase === 'acting') && enc.actor;
    if (!id || !chars[id] || !Battle.turnMode(game.world)) return null;
    const key = id;
    const b = game.ui.banner;
    const now = Date.now();
    if (!b || b.key !== key) game.ui.banner = { key, at: now, round: !b || b.inRound !== enc.beat ? enc.beat + 1 : null, inRound: enc.beat };
    const cur = game.ui.banner;
    const gone = now - cur.at;
    if (gone > BANNER_MS) return null;
    if (gone < BANNER_MS) setTimeout(() => { if (game.ui.banner === cur && game.screen === 'battle') game.render(); }, BANNER_MS - gone + 20);
    const c = chars[id];
    return h('div', { class: 'turn-banner ' + (c.side === 'party' ? 'party' : 'enemy'), style: { animationDelay: `-${gone}ms` }, 'aria-live': 'polite' },
      cur.round ? h('span', { class: 'tb-round' }, `Beat ${cur.round}`) : null,
      h('span', { class: 'tb-who' }, c.name));   // the name only (the user, 2026-12-18: no "they act" line)
  }

  // ---- Who the player runs in single mode (Battle.manual) ----------------------------------------------------------------
  const table = (game) => game.ui.bs && game.ui.bs.app && game.ui.bs.app.state;
  function takeOver(game, id) {
    const t = table(game) || game.world;
    Battle.runOnly(t, id);
    game.save();
    game.render();
  }
  // Q: run only the next hero on their feet.
  function nextLead(game) {
    const t = table(game);
    if (!t || Battle.turnMode(t)) return;
    const heroes = t.order.filter((id) => t.characters[id] && t.characters[id].side === 'party' && t.characters[id].control !== 'auto' && C.isActive(t.characters[id]));
    if (heroes.length < 2) return;
    const cur = heroes.indexOf(Battle.lead(t));
    takeOver(game, heroes[(cur + 1) % heroes.length]);
    toast(t.characters[Battle.lead(t)].name);
  }
  function commandChip(game, app) {
    const t = app && app.state;
    const id = t && !Battle.turnMode(t) ? Battle.lead(t) : null;
    return id ? h('button', { class: 'chip command-chip on', title: 'The hero you play. Q: the next hero.', onclick: () => game.openOverlay('orders') }, t.characters[id].name.split(' ')[0]) : null;
  }

  // ---- The screen ------------------------------------------------------------------------------------------------------
  UI.BattleScene = scene;   // for tests

  UI.Screens.battle = function (game) {
    const w = game.world;
    if (!game.ui.result && !w.battle) { game.go(w.explore ? 'explore' : 'town'); return h('div'); }
    const hadBattle = !!w.battle;
    let app = null, enc = null, legal = null, sync = null, human = false;
    if (hadBattle && getAway(game, w.battle.enc)) return UI.Screens.battle(game);
    if (hadBattle) {
      app = battleApp(game);
      enc = w.battle.enc;
      const chars = app.state.characters;
      legal = enc.phase === 'act' ? Combat.legalActions(enc, chars, Combat.currentActor(enc)) : null;
      if (enc.phase !== 'over') P().scheduleAI(app, enc);
      human = !!(legal && !P().aiControlled(app, chars[Combat.currentActor(enc)]));
      sync = human ? P().syncCommand(app, enc, legal) : null;
      if (human) game.ui.turnHero = Combat.currentActor(enc);
      const bu = P().bui(app);
      if (legal && !human && bu.mode !== 'place') { bu.mode = null; bu.pending = null; }
      game.ui.bs = { app, enc, chars, legal, sync, arena: w.battle.arena, map: legal && human ? P().mapState(app, enc, legal) : null };
      app.ui.lastReach = game.ui.bs.map && game.ui.bs.map.reach;
      game.ui.spec = w.battle.spec;
      // A new fight starts with the camera on the player's hero (a fixed view does not carry over).
      if (game.ui.camFor !== enc) { game.ui.camFor = enc; game.ui.camAt = null; }
      // The party as the fight found it, and the harm it takes by place, for the account at the end.
      if (!game.ui.fight || game.ui.fight.enc !== enc) game.ui.fight = { enc, snap: Battle.snapshot(w), tally: Battle.watch(enc, chars) };
      if (enc.phase === 'over') {
        game.ui.finalLog = enc.log.slice(-12);
        game.ui.result = Battle.finish(w);
        game.ui.result.summary = Battle.summary(w, game.ui.fight.snap, game.ui.fight.tally);
      }
    }
    const bs = game.ui.bs;
    if (!game.ui.mv && bs) {
      UI.MapView.preload();
      const a = bs.arena;
      const vw = VIEW();
      game.ui.mvShape = vw.w + 'x' + vw.h;
      game.ui.mv = UI.MapView.create({ cols: Math.min(vw.w, a ? a.w : bs.enc.grid.w), rows: Math.min(vw.h, a ? a.h : bs.enc.grid.h), scale: UI.MapView.scaleFor(a && a.place, 3), label: 'The battlefield', scene: () => scene(game), onCell: (x, y) => onCell(game, x, y) });
      game.ui.mv.start();
    }
    if (bs && bs.enc) effects(game, bs.enc, bs.chars);
    const live = !game.ui.result;
    const spec = game.ui.spec || {};
    const topExtra = live ? [
      h('span', { class: 'chip num', title: `Tick ${enc.now}; the next beat at ${enc.nextBeat}` }, enc.phase !== 'setup' ? `Beat ${enc.beat + 1} · t${enc.now}` : 'Ready'),
      commandChip(game, app),
      ibtn('shield', 'Reaction orders: what each hero does when a blow comes', () => game.openOverlay('orders')),
      declaredPop(game, app, enc),
    ] : null;
    return h('div', { class: 'battle-screen' + (live ? '' : ' over') },
      UI.Bits.topBar(game, { title: spec.name || 'Battle', extra: topExtra, mapToggle: true }),
      h('div', { class: 'battle-body' },
        h('div', { class: 'battle-main' },
          live ? timeline(game, app, enc) : null,
          h('div', { class: 'stage' },
            game.ui.mv ? game.ui.mv.el : null,
            live && bs.map && game.ui.mv && bs.arena && (bs.arena.w > game.ui.mv.cols || bs.arena.h > game.ui.mv.rows) ? panPad(game) : null,
            live ? turnBanner(game, enc, bs.chars) : null,
            live && game.ui.reacting ? reactionCard(game) : null,
            !live ? resultCard(game) : null)),
        live ? h('div', { class: 'battle-side' }, P().phasePanel(app, enc, legal, sync), logPanel(game, enc)) : null));
  };

  // Enter commits the action being built; Escape lets go of a chosen target or square.
  if (typeof document !== 'undefined' && !UI._battleKeys) {
    UI._battleKeys = true;
    document.addEventListener('keydown', (e) => {
      const game = UI.Game;
      if (!game || game.screen !== 'battle' || game.overlay || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/INPUT|TEXTAREA|SELECT|BUTTON/.test((e.target && e.target.tagName) || '')) return;
      const r = game.ui.reacting;
      if (r) {
        const n = Number(e.key);
        if (n >= 1 && n <= r.model.choices.length) { e.preventDefault(); answer(game, r.model.choices[n - 1].value); }
        else if (e.key === 'Escape') { e.preventDefault(); answer(game, null); }
        return;
      }
      if (e.key === 'Enter') { const b = document.querySelector('.battle-screen .act-line.on') || document.querySelector('.battle-screen .cmd-grid .cmd-tab.on') || document.querySelector('.battle-screen .ab-bar .ab-slot.on'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
      if (e.key === 'v' || e.key === 'V') { e.preventDefault(); UI.Bits.toggleCleanMap(game); return; }
      // Arrow keys pan the view by hand; C goes back to whoever's turn it is.
      const arrow = { ArrowLeft: [-PAN_STEP, 0], ArrowRight: [PAN_STEP, 0], ArrowUp: [0, -PAN_STEP], ArrowDown: [0, PAN_STEP] }[e.key];
      if (arrow) { e.preventDefault(); panBy(game, arrow[0], arrow[1]); return; }
      if (e.key === 'c' || e.key === 'C') { e.preventDefault(); recentre(game); return; }
      if (e.key === 'q' || e.key === 'Q') { e.preventDefault(); nextLead(game); return; }
      if (e.key === 'z' || e.key === 'Z') { const b = document.querySelector('.battle-screen .mode-quick'); if (b) { e.preventDefault(); b.click(); return; } }
      if (e.key === 'x' || e.key === 'X') { const b = document.querySelector('.battle-screen .mode-power'); if (b) { e.preventDefault(); b.click(); return; } }
      if (e.key === 'm' || e.key === 'M') { const b = document.querySelector('.battle-screen .ab-more'); if (b) { e.preventDefault(); b.click(); return; } }
      if (e.key === 'u' || e.key === 'U') { const b = document.querySelector('.battle-screen .stand-up'); if (b) { e.preventDefault(); b.click(); return; } }
      if (e.key === 'Tab') { const b = document.querySelector(e.shiftKey ? '.battle-screen .tgt-prev' : '.battle-screen .tgt-next'); if (b) { e.preventDefault(); b.click(); return; } }
      if (e.key === 'e' || e.key === 'E') { const b = document.querySelector('.battle-screen .cmd-end .end'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
      if (e.key === 'r' || e.key === 'R') { const b = document.querySelector('.battle-screen .cmd-end .repeat'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
      const n = e.key === '0' ? 10 : Number(e.key);
      if (n >= 1 && n <= 10) { const tabs = document.querySelectorAll('.battle-screen .pick-btn'); if (tabs[n - 1]) { e.preventDefault(); tabs[n - 1].click(); } }
      if (e.key === 'Escape') {
        const bs = game.ui.bs;
        const cmd = bs && bs.app && P().bui(bs.app).cmd;
        if (cmd && cmd.editing != null) { cmd.editing = null; game.render(); }
        else if (cmd && cmd.open) { cmd.open = null; game.render(); }
        else if (cmd && (cmd.target || cmd.moveTo || cmd.castAt)) { cmd.target = null; cmd.moveTo = null; cmd.castAt = null; game.render(); }
      }
    });
  }

  UI.Screens.gameover = function (game) {
    const w = game.world;
    const survivors = World.living(w);
    const auto = G.Save.read('auto');
    return h('div', { class: 'gameover stack' },
      h('div', { class: 'panel stack' },
        h('h1', null, survivors.length ? 'The company falls' : 'None remain'),
        h('p', { class: 'muted' }, survivors.length ? 'Everyone who could stand is down. The dead wait in the village to be recruited again. Whatever walks away from a fight like this does not always take its time.' : 'There is no one to carry the dead home. For now, the dead do not stay dead.'),
        h('div', { class: 'row' },
          survivors.length ? h('button', { class: 'primary', onclick: () => { const r = G.Town.leftForDead(w); if (r.ok) { game.save(); game.go(w.explore ? 'explore' : 'town'); } } }, `Wake in ${((G.Content.world.places || {})[G.World.homeOf(w)] || {}).name || 'town'} (lose half your gold)`) : null,
          !survivors.length ? h('button', { class: 'primary', onclick: () => { const r = G.Town.riseAgain(w); if (r.ok) game.travel(G.World.homeGo(w)); } }, `Rise again in ${((G.Content.world.places || {})[G.World.homeOf(w)] || {}).name || 'the village'} (lose half your gold)`) : null,
          auto ? h('button', { onclick: () => game.loadWorld(auto.world) }, 'Reload the last autosave') : null,
          h('button', { onclick: () => game.go('title') }, 'Title screen'))));
  };
})(globalThis.BBB);
