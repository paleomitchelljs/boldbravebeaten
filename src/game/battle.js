/*
 * Fights in the game: building foes from an encounter spec, starting the engine's encounter,
 * and settling it (XP, loot, standing, flags) when it ends. DOM-free; the battle screen
 * (src/ui/views/battle.js) drives the engine itself through a table state from Battle.table.
 *
 * An encounter spec (data/places.yaml `encounters`):
 *   foes: [{monster, n, name} | {template, level, n, name}]
 *   flags: set on victory     arena: {w, h}     text: shown at the start     parley: npc id
 *
 * A fight on the map keeps the map's ground (deep water, shallows, rubble) and draws in any other group that is awake,
 * close (game.joinDistance), in sight of it and inside the slice the fight is played on.
 */
(function (G) {
  'use strict';
  const C = G.Character;
  const R = G.Rand;
  const Combat = G.Combat;
  const World = G.World;

  function buildFoes(spec) {
    const foes = [];
    for (const e of spec.foes || []) {
      const n = e.n || 1;
      for (let i = 0; i < n; i++) {
        if (e.monster) {
          const made = G.Enemies.makeMonster(e.monster, { name: e.name && n === 1 ? e.name : undefined, n: n > 1 ? i : 0 });
          // An encounter may dress its monster differently (another colour of the same creature).
          if (e.sprite) for (const m of made) m.sprite = Object.assign({}, m.sprite, e.sprite);
          foes.push(...made);
        } else {
          foes.push(G.Enemies.generate(e.template, e.level || 1, { seed: R.int(1, 1e9), name: e.name && n === 1 ? e.name : undefined }));
        }
      }
    }
    for (const f of foes) { f.side = 'enemy'; f.control = 'auto'; }
    return foes;
  }

  // The state object the battle screen expects: { characters, order, encounter, settings, secrets }.
  function table(world) {
    const b = world.battle;
    if (!b) return null;
    if (!b._table) {
      const allies = b.allies || {};
      b._table = { characters: Object.assign({}, world.chars, allies, b.foes), order: Object.keys(world.chars).concat(Object.keys(allies), Object.keys(b.foes)), encounter: b.enc, settings: world.settings, secrets: world.secrets, lore: { log: [] } };
    }
    b._table.encounter = b.enc;
    return b._table;
  }

  // ---- The arena: a fight is played on a slice of the dungeon you were walking ----------------------------
  // A square the fighters cannot enter: rock, walls, shut doors and the furniture, chests and people on the floor.
  function blocked(world, x, y, anchor) {
    if (anchor && anchor.x === x && anchor.y === y) return false;
    const c = G.Explore.cell(world, x, y);
    // A shut ordinary door does not keep a fight apart: it gets kicked open.
    return ['wall', 'rock', 'locked', 'chest', 'npc', 'shrine', 'monster'].includes(c.kind) || (c.kind === 'prop' && c.solid);
  }

  const closed = (arena, k) => arena.wall[k] || arena.ground[k] === 'deepWater';

  // Can the party's square reach `to` without crossing a wall or deep water?
  function connected(arena, from, to) {
    const seen = { [from.x + ',' + from.y]: 1 }, q = [from];
    while (q.length) {
      const p = q.shift();
      if (p.x === to.x && p.y === to.y) return true;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const nx = p.x + dx, ny = p.y + dy, k = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= arena.w || ny >= arena.h || seen[k] || closed(arena, k)) continue;
        seen[k] = 1; q.push({ x: nx, y: ny });
      }
    }
    return false;
  }

  // Squares nearest `from` that are open and unclaimed, nearest first (breadth-first through the open floor).
  function nearestOpen(arena, from, taken, n) {
    const out = [], seen = { [from.x + ',' + from.y]: 1 }, q = [from];
    while (q.length && out.length < n) {
      const p = q.shift();
      if (!closed(arena, p.x + ',' + p.y) && !taken[p.x + ',' + p.y]) { out.push(p); taken[p.x + ',' + p.y] = 1; }
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const nx = p.x + dx, ny = p.y + dy, k = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= arena.w || ny >= arena.h || seen[k] || closed(arena, k)) continue;
        seen[k] = 1; q.push({ x: nx, y: ny });
      }
    }
    return out;
  }

  // Cut the window of the map the fight is played on, centred between the party and what it fights.
  function dungeonArena(world, ctx) {
    const g = G.Explore.here(world);
    if (!g || !world.explore) return null;
    const A = G.CONFIG.game.arena || { w: 15, h: 10 };
    // whole: the fight is played on the whole map (A.w × A.h is then only the view); else on a window of it.
    const w = A.whole ? g.w : Math.min(A.w, g.w), h = A.whole ? g.h : Math.min(A.h, g.h);
    const me = world.explore;
    const anchor = ctx && ctx.x != null ? { x: ctx.x, y: ctx.y } : null;
    const cx = anchor ? (me.x + anchor.x) / 2 : me.x, cy = anchor ? (me.y + anchor.y) / 2 : me.y;
    const ox = Math.max(0, Math.min(g.w - w, Math.round(cx - w / 2))), oy = Math.max(0, Math.min(g.h - h, Math.round(cy - h / 2)));
    const wall = {}, ground = {};
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = G.Explore.cell(world, ox + x, oy + y);
      if (c.kind === 'locked' && c.def && c.def.see) { ground[x + ',' + y] = 'bars'; continue; }
      if (blocked(world, ox + x, oy + y, anchor)) { wall[x + ',' + y] = 1; continue; }
      const gr = c.ground;
      if (gr && gr.fight) ground[x + ',' + y] = gr.fight;
    }
    const arena = { place: world.place, ox, oy, w, h, wall, ground, party: { x: me.x - ox, y: me.y - oy }, anchor: anchor ? { x: anchor.x - ox, y: anchor.y - oy } : null };
    // If the window cuts the two sides apart (a long way round), only true walls stay walls.
    if (arena.anchor && !connected(arena, arena.party, arena.anchor)) {
      for (const k of Object.keys(wall)) { const [x, y] = k.split(',').map(Number); const kind = G.Explore.cell(world, ox + x, oy + y).kind; if (kind !== 'wall' && kind !== 'rock') delete wall[k]; }
    }
    return arena;
  }

  // Live traps in the field become terrain (CONFIG.terrain.trap), hidden to every side but those who know them: the
  // party if it has found it, the foes if any of them is of a group in its knownTo. f.def is the trap, f.at its
  // square on the map (finish writes back what became of it).
  function layTraps(world, enc, arena, foes) {
    for (let y = 0; y < arena.h; y++) for (let x = 0; x < arena.w; x++) {
      const mx = arena.ox + x, my = arena.oy + y;
      const c = G.Explore.cell(world, mx, my);
      if (c.kind !== 'trap' || !G.Explore.live(world, c.def, c.st)) continue;
      const f = G.Terrain.add(enc, x, y, 'trap');
      if (!f) continue;
      f.def = c.def;
      f.at = { x: mx, y: my };
      f.key = arena.place + ':' + mx + ',' + my;
      f.knownBy = [];
      if (c.st.found) f.knownBy.push('party');
      if (foes.some((fo) => G.Traps.knows(c.def, fo))) f.knownBy.push('enemy');
    }
  }
  // Magic laid on the map (OVERHAUL.md M7) inside the arena: a rune hidden on its square, a ward zone warding the
  // party standing in it, a binding circle rooting outsiders, a summoning circle remembered for summons (enc.circles).
  function layLaid(world, enc, arena, members, foes) {
    const L = G.CONFIG.magic.lay;
    world.laid = (world.laid || []).filter((l) => l.until > world.minutes);
    enc.circles = [];
    const near = (c, x, y, r) => enc.pos[c.id] && G.Combat.dist(enc.pos[c.id], { x, y }) <= r;
    for (const l of world.laid) {
      if (l.place !== arena.place) continue;
      const x = l.x - arena.ox, y = l.y - arena.oy;
      if (x < 0 || y < 0 || x >= arena.w || y >= arena.h) continue;
      const owner = world.chars[l.owner];
      const r = L.kinds[l.kind].radius;
      const o = l.spell && owner ? G.Magic.makeOption(owner, l.spell, { boost: l.boost }) : null;
      if (l.kind === 'rune' && o) {
        const s = o.spell;
        const f = G.Terrain.add(enc, x, y, 'rune', { elem: s.elem, mag: s.magnitude, owner: l.owner, side: 'party', hidden: true });
        if (f) { f.radius = s.radius; f.condMag = s.condMag; f.terrain = s.terrain; f.ground = s.ground; f.laid = l.id; }
      } else if (l.kind === 'ward' && o) {
        const s = o.spell;
        for (const m of members) if (near(m, x, y, r)) {
          G.Conditions.add(m, 'warded', { beats: Math.round((s.beats || 3) * L.wardMult), mag: s.condMag, kind: s.ward, pool: s.ward === 'magic' ? s.magnitude * 3 : null, src: l.owner });
          G.Combat.log(enc, `The ward zone wraps ${m.name} (${o.label}).`, 'pass');
        }
      } else if (l.kind === 'binding') {
        for (const f of foes) if (near(f, x, y, r) && G.Magic.outsider(f)) {
          G.Conditions.add(f, 'rooted', { beats: L.bindBeats, mag: 1, src: l.owner });
          G.Combat.log(enc, `The binding circle holds ${f.name} where it stands.`, 'hit');
        }
      } else if (l.kind === 'summoning') enc.circles.push({ kind: 'summoning', owner: l.owner, x, y, r });
    }
  }
  // After the fight: a laid rune that sprang is gone from the map.
  function writeBackLaid(world, b) {
    if (!b.arena || b.arena.place !== world.place || !b.enc.tiles) return;
    const left = new Set(G.Terrain.all(b.enc).filter((t) => t.f.kind === 'rune' && t.f.laid).map((t) => t.f.laid));
    const A = b.arena;
    world.laid = (world.laid || []).filter((l) => l.kind !== 'rune' || l.place !== A.place || l.x < A.ox || l.y < A.oy || l.x >= A.ox + A.w || l.y >= A.oy + A.h || left.has(l.id));
  }
  function trapsKnownBy(enc, foes) {
    for (const t of G.Terrain.all(enc)) if (t.f.kind === 'trap' && t.f.def && foes.some((fo) => G.Traps.knows(t.f.def, fo)) && !t.f.knownBy.includes('enemy')) t.f.knownBy.push('enemy');
  }
  // After the fight: a trap that sprang is spent on the map (and found: everyone saw it), one the party saw or knew is found.
  function writeBackTraps(world, b) {
    if (!b.arena || b.arena.place !== world.place || !b.enc.tiles) return;
    for (const t of G.Terrain.all(b.enc)) {
      const f = t.f;
      if (f.kind !== 'trap' || !f.at) continue;
      const st = G.Explore.state(world, f.at.x, f.at.y);
      if (f.sprung) { st.sprung = true; st.sprungAt = world.minutes; }
      if (f.sprung || f.sprungRound != null || (f.knownBy || []).includes('party')) { st.found = true; st.wary = true; }
    }
  }

  // Other groups on the map that hear the fight and come: awake, not beaten or calmed, within game.joinDistance of the
  // party or of the group it fights (or of `from`: any fighter's square, mid-fight), with a clear line to that one, and
  // inside the slice. `skip`: squares already in the fight. Returns [{x, y, def, spec}] in map squares.
  function joiners(world, arena, anchor, from, skip) {
    const me = { x: world.explore.x, y: world.explore.y };
    const near = (q) => (from || [me, anchor]).some((at) => at && G.Combat.dist(at, q) <= r && G.Explore.lineClear(world, q.x, q.y, at.x, at.y));
    const r = G.CONFIG.game.joinDistance || 0;
    const g = G.Explore.here(world);
    const out = [];
    if (!r) return out;
    for (let y = arena.oy; y < arena.oy + arena.h; y++) for (let x = arena.ox; x < arena.ox + arena.w; x++) {
      if (anchor && x === anchor.x && y === anchor.y) continue;
      if (skip && skip[x + ',' + y]) continue;
      const def = g.legend[g.rows[y][x]];
      if (!def || def.kind !== 'monster') continue;
      const st = G.Explore.state(world, x, y);
      if (st.done || st.pacified || (def.asleep && !st.woken)) continue;
      if (!near({ x, y })) continue;
      out.push({ x, y, def, spec: G.Explore.encounterSpec(world, def) });
    }
    return out;
  }

  // Put the sides on the arena: the foes where they stood (or across the room if they came to you), the party where it
  // was, and each group that joined around its own square.
  function placeOnArena(enc, arena, partyIds, foeIds, joined) {
    const taken = {};
    // The side with an anchor claims its squares first.
    let seed = arena.anchor;
    if (!seed) {
      // A wandering group: the open square farthest from the party that is still in sight of the window's middle.
      let best = null, bd = -1;
      for (let y = 0; y < arena.h; y++) for (let x = 0; x < arena.w; x++) {
        if (arena.wall[x + ',' + y]) continue;
        const d = G.Combat.dist({ x, y }, arena.party);
        if (d > bd && d <= 5) { bd = d; best = { x, y }; }
      }
      seed = best || arena.party;
    }
    const foeSq = nearestOpen(arena, seed, taken, foeIds.length);
    for (const j of joined || []) {
      const sq = nearestOpen(arena, { x: j.x - arena.ox, y: j.y - arena.oy }, taken, j.ids.length);
      j.ids.forEach((id, i) => { enc.pos[id] = sq[i] || { x: 0, y: 0 }; });
    }
    const partySq = nearestOpen(arena, arena.party, taken, partyIds.length);
    foeIds.forEach((id, i) => { enc.pos[id] = foeSq[i] || { x: 0, y: 0 }; });
    partyIds.forEach((id, i) => { enc.pos[id] = partySq[i] || { x: 0, y: 0 }; });
  }

  // Under a roof or ground (not lit throughout: Explore.litThroughout) the fight is in the dark (Combat.litAt): the
  // place's lit squares inside the arena, and the party's best carried light (Explore.lightRadius) around each of its
  // standing fighters. PROVISIONAL: every member carries the party's light; foes carry none.
  function darken(world, enc, arena) {
    if (!G.Explore || G.Explore.litThroughout(world)) return;
    const lit = {};
    for (const k of Object.keys(G.Explore.litSquares(world))) {
      const [x, y] = k.split(',').map(Number);
      if (x >= arena.ox && y >= arena.oy && x < arena.ox + arena.w && y < arena.oy + arena.h) lit[(x - arena.ox) + ',' + (y - arena.oy)] = 1;
    }
    enc.dark = { lit, carry: { party: G.Explore.lightRadius(world) } };
  }

  // opts: { surprise: the side caught off guard ('party' | 'enemy': it starts late on the clock), factor (ambushFactor), ctx: {x, y}, canFlee (false: no getting away) }
  function start(world, spec, opts) {
    opts = opts || {};
    const foes = buildFoes(spec);
    if (world.explore && G.Explore) G.Explore.noise(world, 'fight');
    const arena = spec.arena ? null : dungeonArena(world, opts.ctx);
    const joined = arena ? joiners(world, arena, opts.ctx && opts.ctx.x != null ? opts.ctx : null) : [];
    for (const j of joined) { const more = buildFoes(j.spec); j.ids = more.map((f) => f.id); foes.push(...more); }
    const foeMap = {};
    for (const f of foes) foeMap[f.id] = f;
    World.loadSupplies(world);
    // Familiars and animal companions fight beside their owners.
    if (G.Companions) G.Companions.ensure(world);
    const allies = {};
    for (const b of G.Companions ? G.Companions.fighting(world) : []) allies[b.id] = b;
    const members = World.active(world).concat(Object.values(allies));
    for (const c of members) c.hero = !!world.hero;
    const chars = Object.assign({}, world.chars, allies, foeMap);
    const a = arena || spec.arena || { w: 11, h: 7 };
    const enc = Combat.createEncounter(spec.name || 'Battle', members.map((c) => c.id).concat(foes.map((f) => f.id)), chars, a.w, a.h);
    if (arena) {
      for (const k of Object.keys(arena.wall)) { const [x, y] = k.split(',').map(Number); G.Terrain.add(enc, x, y, 'dungeonWall'); }
      for (const [k, kind] of Object.entries(arena.ground)) { const [x, y] = k.split(',').map(Number); G.Terrain.add(enc, x, y, kind); }
      const joinIds = new Set(joined.flatMap((j) => j.ids));
      placeOnArena(enc, arena, members.map((c) => c.id), foes.filter((f) => !joinIds.has(f.id)).map((f) => f.id), joined);
      layTraps(world, enc, arena, foes);
      layLaid(world, enc, arena, members, foes);
      darken(world, enc, arena);
    }
    // The side caught off guard starts late: CONFIG.clock.surprise ticks, more against an ambusher (factor: what it
    // keeps, ambushFactor: 0.5 → ×1, 0.25 → ×1.5, 0 → ×2).
    if (opts.surprise) enc.surprise = { side: opts.surprise, ticks: Math.round(G.CONFIG.clock.surprise * (2 - 2 * (opts.factor == null ? 0.5 : opts.factor))) };
    world.battle = { enc, foes: foeMap, allies, spec, joined: joined.map((j) => ({ x: j.x, y: j.y, spec: j.spec })), arena: arena ? { place: arena.place, ox: arena.ox, oy: arena.oy, w: arena.w, h: arena.h } : null, ctx: opts.ctx || null, canFlee: opts.canFlee !== false, startedDay: world.day };
    world.stats.fights++;
    for (const line of monsterLore(world, foes)) Combat.log(enc, line, 'pass');
    if (spec.text) World.logLine(world, spec.text, 'fight');
    for (const j of joined) World.logLine(world, `${j.def.label || 'More of them'} hear${j.def.label ? 's' : ''} the fighting and come${j.def.label ? 's' : ''} running.`, 'fight');
    return world.battle;
  }

  // The scope of a party's ambush: sleepers hit hardest; a party with an ambusher does best.
  function ambushFactor(world) {
    const best = Math.max(0, ...World.active(world).map((c) => C.rank(c, 'ambusher')));
    return best >= 2 ? 0 : best === 1 ? 0.25 : 0.5;
  }

  // A fight spills over: at its start and each beat, the party sees what its fighters see from where they stand, and
  // any group the fight has come near (Battle.joiners, from every fighter's square) comes running, around its own
  // square, onto the timeline half a beat from now. Returns the log lines.
  function reinforce(world) {
    const b = world.battle;
    if (!b || !b.arena || !world.explore || b.arena.place !== world.place) return [];
    const enc = b.enc, A = b.arena, t = table(world), chars = t.characters;
    const onMap = (id) => ({ x: enc.pos[id].x + A.ox, y: enc.pos[id].y + A.oy });
    const standing = enc.ids.filter((id) => chars[id] && C.isActive(chars[id]) && enc.pos[id]);
    for (const id of standing) if (chars[id].side === 'party') G.Explore.markSeen(world, onMap(id));
    const skip = {};
    if (b.ctx && b.ctx.x != null) skip[b.ctx.x + ',' + b.ctx.y] = 1;
    for (const j of b.joined || []) skip[j.x + ',' + j.y] = 1;
    const lines = [];
    for (const j of joiners(world, A, null, standing.map(onMap), skip)) {
      const more = buildFoes(j.spec);
      const at = { x: j.x - A.ox, y: j.y - A.oy };
      G.Terrain.remove(enc, at.x, at.y, (f) => f.kind === 'dungeonWall');
      const sq = openNear(enc, at, more.length);
      more.forEach((f, i) => {
        b.foes[f.id] = f; chars[f.id] = f; t.order.push(f.id);
        enc.ids.push(f.id);
        enc.pos[f.id] = sq[i] || at;
        if (enc.clock && enc.now != null && G.Combat.enter) G.Combat.enter(enc, f.id);
      });
      b.joined.push({ x: j.x, y: j.y, spec: j.spec });
      trapsKnownBy(enc, more);
      const line = `${j.def.label || 'More of them'} hear${j.def.label ? 's' : ''} the fighting and come${j.def.label ? 's' : ''} running.`;
      G.Combat.log(enc, line, 'fight');
      lines.push(line);
    }
    for (const l of lines) World.logLine(world, l, 'fight');
    return lines;
  }

  // Free squares nearest `from` in a fight under way (breadth-first through squares one can stand on).
  function openNear(enc, from, n) {
    const held = {};
    for (const id of enc.ids) if (enc.pos[id]) held[enc.pos[id].x + ',' + enc.pos[id].y] = 1;
    const out = [], seen = { [from.x + ',' + from.y]: 1 }, q = [from];
    while (q.length && out.length < n) {
      const p = q.shift();
      if (G.Terrain.passable(enc, p.x, p.y) && !held[p.x + ',' + p.y]) { out.push(p); held[p.x + ',' + p.y] = 1; }
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const nx = p.x + dx, ny = p.y + dy, k = nx + ',' + ny;
        if (seen[k] || !G.Terrain.passable(enc, nx, ny)) continue;
        seen[k] = 1; q.push({ x: nx, y: ny });
      }
    }
    return out;
  }

  // Has the party got away? Asked at each beat (CONFIG.disengage). Every foe still standing either can't reach
  // striking distance of anyone in the party (a wall across the way, or held where it stands) or couldn't in `outrun`
  // beats of running, and none has a missile or a spell with a clear line to them. The fallen count: a foe that can
  // reach one of yours lying on the floor keeps the fight going. Returns { ok, why }.
  function disengaged(world) {
    const b = world.battle;
    if (!b || b.canFlee === false) return { ok: false };
    const enc = b.enc;
    const chars = table(world).characters;
    const T = G.Terrain;
    const mine = enc.ids.filter((id) => chars[id] && chars[id].side === 'party' && !chars[id].status.dead && enc.pos[id]);
    const theirs = enc.ids.filter((id) => chars[id] && chars[id].side !== 'party' && C.isActive(chars[id]) && enc.pos[id]);
    if (!mine.some((id) => C.isActive(chars[id])) || !theirs.length) return { ok: false };
    const D = G.CONFIG.disengage || { outrun: 2 };
    const near = (p, q, r) => G.Combat.dist(p, q) <= r;
    for (const id of theirs) {
      const f = chars[id], at = enc.pos[id];
      const opts = C.attackOptions(f);
      const shoots = opts.some((o) => o.ranged) || (G.Magic && G.Magic.castableOptions(f).some((o) => o.ranged));
      if (shoots && mine.some((m) => !T.lineCheck(enc, at, enc.pos[m], 'missile').blocked)) return { ok: false, why: `${f.name} can still shoot` };
      const reach = Math.max(1, ...opts.filter((o) => !o.ranged).map((o) => o.maxRange || 1));
      if (mine.some((m) => near(at, enc.pos[m], reach))) return { ok: false, why: `${f.name} is on you` };
      if (G.Conditions && !G.Conditions.canMove(f)) continue;
      const run = C.squaresIn(f, D.outrun * G.CONFIG.clock.beat);
      const map = T.costMap(enc, at, f);
      for (let y = 0; y < enc.grid.h; y++) for (let x = 0; x < enc.grid.w; x++) {
        if (map.cost[map.idx(x, y)] > run || !T.canStand(enc, x, y, f)) continue;
        if (mine.some((m) => near({ x, y }, enc.pos[m], reach))) return { ok: false, why: `${f.name} can reach you` };
      }
    }
    return { ok: true };
  }

  // The party has got away (disengaged): the fight ends, and on the map they stand where the first of them stood on
  // the field, not back at the way in.
  function getAway(world) {
    const b = world.battle;
    const lead = b.arena && World.active(world).find((c) => b.enc.pos[c.id]);
    const at = lead && { x: b.arena.ox + b.enc.pos[lead.id].x, y: b.arena.oy + b.enc.pos[lead.id].y };
    const res = finish(world, 'fled');
    if (at && world.explore) { world.explore.x = at.x; world.explore.y = at.y; G.Explore.markSeen(world); }
    res.lines.unshift('You get clear: nothing can come after you.');
    return res;
  }

  // Monster Lore (feat): what someone in the party knows of each creature here, once a kind.
  const RESIST_WORDS = { P: 'piercing', S: 'slashing', B: 'blunt', fire: 'fire', frost: 'frost', lightning: 'lightning', venom: 'venom', magic: 'magic', mind: 'the mind', life: 'life', light: 'light', spirit: 'spirit' };
  function monsterLore(world, foes) {
    const sage = World.active(world).find((c) => C.rank(c, 'monster_lore'));
    if (!sage) return [];
    const out = [], seen = {};
    for (const f of foes) {
      if (!f.monster || seen[f.monster]) continue;
      seen[f.monster] = true;
      const none = [], less = [], more = [];
      for (const [k, word] of Object.entries(RESIST_WORDS)) {
        const m = C.damageMult(f, k);
        if (m === 0) none.push(word); else if (m < 1) less.push(word); else if (m > 1) more.push(word);
      }
      const gifts = [];
      if (C.tireless(f)) gifts.push('never tires');
      if (f.traits && f.traits.regrow) gifts.push('regrows its wounds unless burned');
      if (f.traits && f.traits.displacement) gifts.push('is never quite where it seems');
      if (G.Effects.has(f, 'flying')) gifts.push('flies');
      if (G.Effects.has(f, 'incorporeal')) gifts.push('is touched only by enchanted weapons');
      const bits = [none.length ? `nothing from ${none.join(', ')}` : null, less.length ? `little from ${less.join(', ')}` : null, more.length ? `more from ${more.join(', ')}` : null].filter(Boolean);
      const name = f.name.replace(/ \d+$/, '');
      out.push(`${sage.name} knows the ${name}: ${bits.length ? `it takes ${bits.join('; ')}` : 'no resistances'}${gifts.length ? `; it ${gifts.join(', ')}` : ''}.`);
    }
    return out;
  }

  // A fight won while one of the party lies dead but still revivable (CONFIG.magic.revive.afterFight): a companion on
  // their feet with a Life spell that calls back the dead, and the points for it, casts it; else the party's best at
  // Medicine gets one try. Called back, they are alive but unconscious. Returns log lines.
  function saveFallen(enc, chars) {
    const A = G.CONFIG.magic.revive && G.CONFIG.magic.revive.afterFight;
    if (!A || !G.Magic) return [];
    const per = G.CONFIG.magic.transfer.staminaPerCON;
    const party = enc.ids.map((id) => chars[id]).filter((c) => c && c.side === 'party');
    const out = [];
    for (const c of party) {
      if (!G.Magic.revivable(enc, c)) continue;
      const helpers = party.filter((h) => h !== c && C.isActive(h));
      if (!helpers.length) continue;
      let cast = null;
      for (const h of helpers) {
        const give = (o) => Math.min(Math.ceil(o.spell.magnitude / 2), Math.floor((h.stamina - 1) / per));
        const o = G.Magic.spellOptions(h)
          .filter((x) => x.kind === 'cast' && !x.power && G.Magic.callsBack(x.spell) && !x.unprepped && G.Magic.prepCount(h, x.prep) > 0 && (x.spell.shape !== 'give' || give(x) > 0))
          .sort((x, y) => x.spell.tier - y.spell.tier)[0];
        if (!o) continue;
        G.Magic.spendPrep(h, o.prep);
        if (o.spell.shape === 'give') h.stamina -= give(o) * per;
        cast = `${h.name} casts ${o.label} over ${c.name}. ${G.Magic.revive(c)}`;
        break;
      }
      if (cast) { out.push(cast); continue; }
      const r = G.Skills.bestCheck(helpers, A.skill, A.tn);
      const roll = `Medicine ${r.roll} + ${r.mod} = ${r.total} against ${r.tn}`;
      out.push(r.ok ? `${r.name} works over ${c.name} (${roll}). ${G.Magic.revive(c)}` : `${r.name} works over ${c.name}, but it is too late (${roll}).`);
    }
    return out;
  }

  // Settle a finished (or fled) battle. Returns { result: 'won'|'lost'|'fled'|'draw', lines, loot }.
  function finish(world, how) {
    const b = world.battle;
    const t = table(world);
    const enc = b.enc;
    const out = { result: how || null, lines: [], loot: [] };
    const alive = (side) => enc.ids.some((id) => t.characters[id] && (side === 'party' ? t.characters[id].side === 'party' : t.characters[id].side !== 'party') && C.isActive(t.characters[id]));
    if (!out.result) out.result = alive('party') && !alive('enemy') ? 'won' : alive('enemy') && !alive('party') ? 'lost' : 'draw';
    if (out.result === 'won') out.lines.push(...saveFallen(enc, t.characters));
    Combat.cleanup(enc, t.characters);
    writeBackTraps(world, b);
    writeBackLaid(world, b);
    const foes = Object.values(b.foes).filter((f) => !f.conjured);
    if (out.result === 'won') {
      const fallen = foes;
      let xp = 0;
      const loot = { gold: 0, goods: [], gear: [] };
      const dead = {};
      for (const f of fallen) {
        xp += f.xp || 0;
        G.Loot.merge(loot, G.Loot.fromFoe(f));
        if (f.status.dead) { dead[f.faction] = (dead[f.faction] || 0) + 1; world.stats.kills++; if (f.faction && f.faction === (G.CONFIG.game.bounty || {}).on) world.bounty = (world.bounty || 0) + 1; }
      }
      if (b.spec.loot) G.Loot.merge(loot, G.Loot.roll(b.spec.loot));
      for (const j of b.joined || []) if (j.spec.loot) G.Loot.merge(loot, G.Loot.roll(j.spec.loot));
      out.lines.push(...World.grantXP(world, xp));
      for (const [fac, n] of Object.entries(dead)) if (fac && fac !== 'null') out.lines.push(...G.Factions.killed(world, fac, n));
      out.loot = G.Loot.give(world, loot);
      for (const fl of b.spec.flags || []) World.setFlag(world, fl);
      for (const [f, d] of Object.entries(b.spec.standing || {})) out.lines.push(...G.Factions.change(world, f, d, b.spec.label || 'the fight'));
      if (b.ctx && b.ctx.x != null) G.Explore.resolveSquare(world, b.ctx.x, b.ctx.y, 'defeated', b.spec);
      for (const j of b.joined || []) G.Explore.resolveSquare(world, j.x, j.y, 'defeated', j.spec);
    }
    // Clean up conjured creatures and put supplies back in the pack. A familiar lost tears at its owner.
    if (G.Companions) out.lines.push(...G.Companions.afterFight(world));
    World.collectSupplies(world);
    if (out.result === 'won' || out.result === 'fled') World.breather(world);
    for (const l of World.updateQuests(world)) out.lines.push(l);
    world.battle = null;
    return out;
  }

  // ---- What a fight cost (archive/docs/melee/history/PLAN-tuning.md step 8) ------------------------------------------------------------------------
  // The party as it stood when the fight began (snapshot), the wounds it took by location as the blows landed (watch),
  // and the one-panel account at the end (summary): who was hurt and where, stamina and weariness, gear worn.
  const gearOf = (c) => {
    const out = [];
    const seen = new Set();
    const add = (it, label, now, max) => { if (it && max && !seen.has(it)) { seen.add(it); out.push({ name: label, now, max }); } };
    for (const p of C.armorPieces(c)) add(p, G.Items.itemName(p), Math.max(0, p.durability), G.Items.armorMaxDurability(p));
    if (c.shield) add(c.shield, G.Items.itemName(c.shield), Math.max(0, c.shield.durability), C.shieldInfo(c) ? C.shieldInfo(c).maxDurability : 0);
    for (const w of c.weapons || []) if (!w.natural && [c.wield, c.offhand, c.sidearm].includes(w.id)) add(w, G.Items.itemName(w), G.Items.weaponDurability(w), G.Items.weaponMaxDurability(w));
    return out;
  };

  function snapshot(world) {
    const out = {};
    for (const c of World.party(world)) out[c.id] = { stamina: c.stamina, max: C.maxStamina(c), weary: c.weary || 0, wounds: C.wounds(c).map((w) => Object.assign({}, w)), dead: !!c.status.dead, gear: gearOf(c) };
    return out;
  }

  // Count the harm each of the party takes by place. Chains whatever already watches enc.onHit (a sim's metrics).
  function watch(enc, chars) {
    const tally = {};
    const prev = enc.onHit;
    enc.onHit = (ev) => {
      if (prev) prev(ev);
      const t = ev && ev.target;
      if (!t || !chars[t.id] || chars[t.id].side !== 'party' || !(ev.sev > 0)) return;
      const k = ev.location || 'body';
      const row = tally[t.id] || (tally[t.id] = {});
      row[k] = (row[k] || 0) + ev.sev;
    };
    return tally;
  }

  // One row a hero: { id, name, state, stamina {was, now, max}, weary {was, now}, wounds [Character.describeWounds,
  // with fresh: taken in this fight], where [{place, points}] (severity dealt there), gear [{name, was, now, max}] }.
  function summary(world, snap, tally) {
    snap = snap || {};
    tally = tally || {};
    const names = (G.CONFIG.locations && G.CONFIG.locations.names) || {};
    return World.party(world).map((c) => {
      const was = snap[c.id] || { stamina: c.stamina, max: C.maxStamina(c), weary: c.weary || 0, wounds: [], gear: [] };
      const old = (was.wounds || []).map((w) => `${w.place}${w.kind}${w.sev}`);
      const wounds = C.describeWounds(c).map((w) => { const i = old.indexOf(`${w.place}${w.kind}${w.sev}`); if (i >= 0) old.splice(i, 1); return Object.assign(w, { fresh: i < 0 }); });
      const where = Object.entries(tally[c.id] || {}).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ place: names[k] || k, points: Math.round(v) }));
      const now = gearOf(c);
      const gear = now.map((g) => { const b = was.gear.find((x) => x.name === g.name); return { name: g.name, was: b ? b.now : g.now, now: g.now, max: g.max }; }).filter((g) => g.now < g.max || g.was !== g.now);
      return {
        id: c.id, name: c.name, state: c.status.dead ? 'dead' : !C.isActive(c) ? 'down' : 'standing',
        stamina: { was: was.stamina, now: c.stamina, max: C.maxStamina(c) }, weary: { was: was.weary, now: c.weary || 0 },
        wounds, where, gear,
      };
    });
  }

  // The game's hook on the timeline (Combat.begin's io.onBeat): at the start and each beat, groups the fight comes near
  // join (reinforce); with `away`, at each beat a party no foe can come at has got away (the fight stops, phase
  // 'away', for the screen to end it with getAway).
  function onBeat(world, opts) {
    opts = opts || {};
    return (enc, chars, when) => {
      reinforce(world);
      if (opts.away && when === 'beat' && enc.phase !== 'over' && disengaged(world).ok) enc.phase = 'away';
    };
  }

  // ---- Who the player runs: autopilot (the user, 2026-12-15) -----------------------------------------------------
  // settings.manual: the heroes the player runs; every other hero is on autopilot (the AI, as companions are). Unset:
  // one hero, the first in the order. If none of the player's is on their feet, the first hero up passes to the player,
  // so one hero is always the player's. `t`: a table (Battle.table) or a world: { characters|chars, order, settings }.
  function heroIds(t) {
    const chars = t.characters || t.chars || {};
    const order = t.partyIds || t.order || Object.keys(chars);
    return order.filter((id) => chars[id] && chars[id].side === 'party' && chars[id].control !== 'auto');
  }
  function manual(t) {
    const s = t.settings || {}, chars = t.characters || t.chars || {};
    const heroes = heroIds(t);
    const ok = (id) => heroes.includes(id) && C.isActive(chars[id]);
    const mine = (s.manual || heroes.slice(0, 1)).filter(ok);
    if (mine.length) return mine;
    const up = heroes.find(ok);
    return up ? [up] : [];
  }
  function lead(t) { return manual(t)[0] || null; }
  function aiRuns(t, c) {
    return !!(c.side === 'party' && c.control !== 'auto' && heroIds(t).includes(c.id) && !manual(t).includes(c.id));
  }
  // Flip one hero's autopilot; the last hero the player runs stays theirs. Returns false when refused.
  function setAutopilot(t, id, on) {
    const s = t.settings;
    const heroes = heroIds(t);
    const cur = (s.manual || heroes.slice(0, 1)).filter((x) => heroes.includes(x));
    const next = on ? cur.filter((x) => x !== id) : cur.includes(id) ? cur : cur.concat(id);
    if (!next.length) return false;
    s.manual = next;
    return true;
  }
  // Run only this hero: everyone else on autopilot (Q, a portrait on the timeline).
  function runOnly(t, id) { t.settings.manual = [id]; }

  G.Battle = { lead, manual, aiRuns, setAutopilot, runOnly, dungeonArena, joiners, reinforce, onBeat, buildFoes, table, start, ambushFactor, disengaged, getAway, finish, snapshot, watch, summary };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
