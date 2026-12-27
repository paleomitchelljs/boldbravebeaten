/*
 * Tilemap: turns the dungeon grid into drawing commands for five layers, back to front:
 *   1 ground        floor tiles, with an ambient-occlusion baseboard under every wall face (47-case bitmask)
 *   2 wall faces    the brick surface facing the camera, one tile tall
 *   3 wall caps     the top surface of the walls, auto-tiled from its neighbours
 *   4 decor, doors  doors, banners, floor markings, sleep markers
 *   5 entities      figures and furniture, sorted by their feet (drawn by MapView)
 *
 * Wall anatomy, in the 3/4 view: a wall square with open floor to its south shows its FACE in its own square, and its
 * CAP one row up. A thick wall's cap is simply the wall square above the face; a wall one square thick with floor on
 * both sides has its cap drawn over the floor row to its north, as the real projection would (figures there are drawn on
 * top of it). Every other wall square is cap.
 *   Caps: a light edge along the top only where the square to the north is open; dark side shadows where the square to
 *   the east or west is not cap; nothing along the bottom (a cap always sits on a cap or a face). Caps that touch merge,
 *   so corners and T-junctions run on without inner borders.
 *   Faces: plain brick, no highlight anywhere; where a run of face stops (a doorway, a gap, a wall turning south) the end
 *   tile shows finished, shadowed side masonry.
 *   Floor runs on through doorways untouched. The planner is pure (no canvas); paint() draws.
 */
(function (G) {
  'use strict';
  const UI = G.UI;
  const T = 16;

  // ---- Bitmask auto-tiling ------------------------------------------------------------------------------------
  const N = 1, NE = 2, E = 4, SE = 8, S = 16, SW = 32, W = 64, NW = 128;

  // A corner only matters when neither of its two sides is set: that reduces 256 masks to the 47 distinct tiles.
  function canon(m) {
    let c = m & (N | E | S | W);
    if (!(m & N) && !(m & E) && (m & NE)) c |= NE;
    if (!(m & S) && !(m & E) && (m & SE)) c |= SE;
    if (!(m & S) && !(m & W) && (m & SW)) c |= SW;
    if (!(m & N) && !(m & W) && (m & NW)) c |= NW;
    return c;
  }

  const solid = (c) => !c || c.kind === 'wall' || c.kind === 'rock';
  const doorLike = (c) => !!c && (c.kind === 'door' || c.kind === 'locked' || (c.kind === 'floor' && (c.ch === '+' || (c.def && (c.def.kind === 'secret' || c.def.kind === 'locked')))));

  // Integer multiplies (Math.imul): a float product past 2^53 loses the low bits, and picks by `% n` then repeat.
  // Per-square picks are keyed on open-world squares (sc.worldAt), so a square looks the same from either side of an
  // edge between places. Set at each entry from the scene (plan, planTiles, animAt) or env (paintTiles).
  let HX = 0, HY = 0;
  const at0 = (o) => { HX = o ? o.x : 0; HY = o ? o.y : 0; };
  const hash = (x, y, k) => rawHash(x + HX, y + HY, k);
  const rawHash = (x, y, k) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k || 0, 2147483647)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0); };

  // The wall geometry of a grid: which squares show face, which show cap.
  function geometry(sc) {
    const cache = {};
    const inGrid = (x, y) => x >= 0 && y >= 0 && x < sc.w && y < sc.h;
    const cell = (x, y) => { const k = x + ',' + y; return k in cache ? cache[k] : (cache[k] = inGrid(x, y) ? sc.cell(x, y) : null); };
    const solidAt = (x, y) => !inGrid(x, y) || solid(cell(x, y));
    const isFace = (x, y) => inGrid(x, y) && solidAt(x, y) && !solidAt(x, y + 1);
    // The cap of a one-square-thick wall, drawn over the floor square to its north.
    const raised = (x, y) => inGrid(x, y) && !solidAt(x, y) && !doorLike(cell(x, y)) && isFace(x, y + 1);
    const isCap = (x, y) => (solidAt(x, y) && solidAt(x, y + 1)) || raised(x, y);
    return { inGrid, cell, solidAt, isFace, raised, isCap };
  }

  // The 8-neighbour mask of a floor square for its shading: bits set where the neighbour is wall or void.
  function maskAt(solidAt, x, y) {
    let m = 0;
    if (solidAt(x, y - 1)) m |= N;
    if (solidAt(x + 1, y - 1)) m |= NE;
    if (solidAt(x + 1, y)) m |= E;
    if (solidAt(x + 1, y + 1)) m |= SE;
    if (solidAt(x, y + 1)) m |= S;
    if (solidAt(x - 1, y + 1)) m |= SW;
    if (solidAt(x - 1, y)) m |= W;
    if (solidAt(x - 1, y - 1)) m |= NW;
    return m;
  }

  // The five layers' commands for the squares x0..x1, y0..y1 (inclusive), in grid squares.
  function plan(sc, x0, y0, x1, y1) {
    at0(sc.worldAt);
    const g = geometry(sc);
    const known = (x, y) => g.inGrid(x, y) && (sc.seen ? sc.seen(x, y) : true);
    const out = { ground: [], low: [], high: [], decor: [], shown: {} };
    const cap = (x, y) => {
      const m = (g.isCap(x, y - 1) ? N : 0) | (g.isCap(x + 1, y) ? E : 0) | (g.isCap(x - 1, y) ? W : 0);
      // Only an open square to the north gets the light edge; a face there (two thin walls one row apart) gets a dark seam.
      const edge = m & N ? null : g.isFace(x, y - 1) ? 'dark' : 'light';
      out.high.push({ t: 'cap', x, y, mask: m, edge });
      if (g.inGrid(x, y)) out.shown[x + ',' + y] = 1;
    };
    for (let y = y0 - 1; y <= y1 + 1; y++) {
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        if (!g.solidAt(x, y)) {
          const c = g.cell(x, y);
          if (known(x, y)) {
            out.shown[x + ',' + y] = 1;
            const door = doorLike(c);
            let m = canon(maskAt(g.solidAt, x, y)) & ~(S | SE | SW);
            if (door) m &= N; // the floor runs straight through a doorway
            out.ground.push({ t: 'floor', x, y, mask: m, v: hash(x, y), color: c.ground ? c.ground.color : null });
            if (door) {
              const horizontal = g.solidAt(x - 1, y) && g.solidAt(x + 1, y);
              out.decor.push({ t: 'door', x, y, sprite: (c.def && c.def.sprite) || null, open: c.kind === 'floor', locked: c.kind === 'locked' || (c.def && c.def.kind === 'locked'), horizontal, side: openSide(g, x, y) });
            } else decal(out, c, x, y, g);
          }
          if (g.raised(x, y) && (known(x, y) || known(x, y + 1))) cap(x, y);
        } else if (g.isFace(x, y)) {
          if (!known(x, y)) continue;
          const ends = (g.isFace(x - 1, y) ? 0 : 1) | (g.isFace(x + 1, y) ? 0 : 2);
          out.low.push({ t: 'face', x, y, ends });
          out.shown[x + ',' + y] = 1;
          // A banner now and then on a plain stretch of wall.
          if (!ends && hash(x, y, 5) % 7 === 0 && !doorLike(g.cell(x - 1, y)) && !doorLike(g.cell(x + 1, y))) out.decor.push({ t: 'banner', x, y, color: hash(x, y, 9) % 2 });
        } else if (known(x, y) || (g.isFace(x, y + 1) && known(x, y + 1)) || (!g.inGrid(x, y) && g.isCap(x, y + 1) && known(x, y + 1))) {
          // (a cap off the edge of the map continues the cap of the edge square below it)
          cap(x, y);
        }
      }
    }
    return out;
  }

  // Things lying flat on the floor.
  // Which way a doorway in a wall opens onto the floor, for its picture: south (a door in the face), else the first of
  // east, west and north that is open.
  function openSide(g, x, y) {
    // Another doorway beside it (a gate two squares wide) is not the floor it opens on.
    const shut = (xx, yy) => g.solidAt(xx, yy) || doorLike(g.cell(xx, yy));
    if (!shut(x, y + 1)) return 'south';
    if (!shut(x + 1, y)) return 'east';
    if (!shut(x - 1, y)) return 'west';
    return 'north';
  }

  function decal(out, c, x, y, g) {
    const st = c.st || {};
    switch (c.kind) {
      case 'stairs': out.decor.push({ t: 'stairs', x, y, sprite: c.def.sprite || null, scale: c.def.scale || null, lift: c.def.lift || 0, noShadow: c.def.shadow === false, side: openSide(g, x, y), up: c.def.up != null ? !!c.def.up : c.def.at === '>' || ((G.Content.world.places[c.def.to] || {}).kind === 'town') }); break;
      case 'drop': out.decor.push({ t: 'drop', x, y, sprite: c.def.sprite || null }); break;
      case 'trap': if (st.found || st.sprung || st.disarmed) out.decor.push({ t: 'trap', x, y, sprite: c.def.sprite || null, state: st.disarmed ? 'off' : st.sprung ? 'sprung' : 'armed' }); break;
      case 'pickup': if (!st.done) out.decor.push({ t: 'twinkle', x, y, good: c.def.good }); break;
      // A loose letter or scroll (`read` with `sprite: scroll`) lies there until read; other words draw nothing here.
      case 'read': if (!st.done && c.def.sprite === 'scroll') out.decor.push({ t: 'note', x, y }); break;
      default: break;
    }
  }

  // ---- Tiles, built once ---------------------------------------------------------------------------------------------------
  const COL = {
    cap: '#1d262d', capFleck: '#232e36', capPit: '#182027',
    lightTop: '#b4cde0', lightMid: '#7193b0', underLight: '#2c3b48',
    sideDark: '#080b0e', sideMid: '#10161b', seam: '#0a0e12',
  };
  const capCache = {}, shadeCache = {};
  let faces = null;

  const canvas16 = () => { const cv = document.createElement('canvas'); cv.width = T; cv.height = T; return cv; };

  // A cap tile for a mask (N/E/W: is the neighbour cap) and its top edge ('light', 'dark' or none).
  function capTile(mask, edge) {
    const key = mask + edge;
    if (capCache[key]) return capCache[key];
    const cv = canvas16();
    const x = cv.getContext('2d');
    const px = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
    px(COL.cap, 0, 0, T, T);
    for (let yy = 0; yy < T; yy++) for (let xx = 0; xx < T; xx++) {
      const hsh = hash(xx, yy, 3) % 23;
      if (hsh === 0) px(COL.capFleck, xx, yy, 1, 1); else if (hsh === 1) px(COL.capPit, xx, yy, 1, 1);
    }
    const top = edge === 'light' ? 3 : edge === 'dark' ? 1 : 0;
    // Dark side shadows where the cap stops to the west or east; they start below the top edge, never wrapping it.
    if (!(mask & W)) { px(COL.sideDark, 0, top, 1, T - top); px(COL.sideMid, 1, top, 1, T - top); }
    if (!(mask & E)) { px(COL.sideDark, 15, top, 1, T - top); px(COL.sideMid, 14, top, 1, T - top); }
    if (edge === 'light') {
      px(COL.lightTop, 0, 0, T, 1); px(COL.lightMid, 0, 1, T, 1); px(COL.underLight, 0, 2, T, 1);
      // Round the outer corners of the edge where the cap also stops at the side.
      if (!(mask & W)) { px(COL.lightMid, 0, 0, 1, 1); px(COL.sideMid, 0, 1, 1, 2); }
      if (!(mask & E)) { px(COL.lightMid, 15, 0, 1, 1); px(COL.sideMid, 15, 1, 1, 2); }
    } else if (edge === 'dark') px(COL.seam, 0, 0, T, 1);
    return (capCache[key] = cv);
  }

  // Face tiles from Dungeon_Tiles.png row 16 (plain brick, its light bottom row darkened). The sheet's tiles carry coloured trim down their edges, so the
  // plain piece repeats the tile's middle columns 4-11; the end pieces add shadowed side masonry, with no light at all.
  function buildFaces(tilesImg) {
    const cv = document.createElement('canvas');
    cv.width = 4 * T; cv.height = T;
    const x = cv.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(tilesImg, T + 4, 16 * T, 8, T, 0, 0, 8, T);
    x.drawImage(tilesImg, T + 4, 16 * T, 8, T, 8, 0, 8, T);
    // The sheet's bottom row is the light lip of its base trim; where our face meets the floor it must be dark, so lay the
    // tile's own dark mortar course (row 11) over it.
    x.drawImage(cv, 0, 11, T, 1, 0, 15, T, 1);
    for (let v = 1; v < 4; v++) {
      x.drawImage(cv, 0, 0, T, T, v * T, 0, T, T);
      const side = (left) => {
        const a = left ? v * T : v * T + T;
        const at = (i) => (left ? a + i : a - 1 - i);
        x.fillStyle = COL.sideDark; x.fillRect(at(0), 0, 1, T);
        x.fillStyle = 'rgba(4,7,10,0.6)'; x.fillRect(Math.min(at(1), at(2)), 0, 2, T);
        x.fillStyle = 'rgba(4,7,10,0.3)'; x.fillRect(at(3), 0, 1, T);
      };
      if (v & 1) side(true);
      if (v & 2) side(false);
    }
    return cv;
  }

  // The shading laid over a floor square: an ambient-occlusion baseboard under a wall face (N), soft side shadow along a
  // wall (E, W), and a little spill at the corners. Nothing for walls to the south: the floor meets their lit cap edge.
  function shade(mask) {
    if (shadeCache[mask]) return shadeCache[mask];
    const cv = canvas16();
    const x = cv.getContext('2d');
    const dark = (a, px, py, w, h) => { x.fillStyle = `rgba(3,6,10,${a.toFixed(3)})`; x.fillRect(px, py, w, h); };
    if (mask & N) { dark(0.78, 0, 0, T, 1); dark(0.62, 0, 1, T, 1); for (let y = 2; y < 14; y++) dark(0.55 * Math.pow(1 - y / 14, 1.4), 0, y, T, 1); }
    if (mask & W) { dark(0.32, 0, 0, 1, T); dark(0.2, 1, 0, 1, T); dark(0.1, 2, 0, 2, T); }
    if (mask & E) { dark(0.32, 15, 0, 1, T); dark(0.2, 14, 0, 1, T); dark(0.1, 12, 0, 2, T); }
    if (mask & NW) { dark(0.35, 0, 0, 2, 3); dark(0.2, 2, 0, 1, 2); }
    if (mask & NE) { dark(0.35, 14, 0, 2, 3); dark(0.2, 13, 0, 1, 2); }
    return (shadeCache[mask] = cv);
  }

  // ---- Painting ---------------------------------------------------------------------------------------------------------------
  // env: { S: pixels per art pixel, ox, oy: pixel offset of grid (0,0), img(name) -> {ok, el}, prop(...), twinkle(...), tick }
  const FLOORS = [[4, 1], [5, 1], [6, 1], [7, 1], [5, 2], [6, 2], [4, 2], [7, 2]];

  function paint(ctx, cmd, env) {
    const S = env.S, size = T * S;
    const X = env.ox + cmd.x * size, Y = env.oy + cmd.y * size;
    const tiles = env.img('tiles');
    switch (cmd.t) {
      case 'floor': {
        const f = FLOORS[cmd.v % FLOORS.length];
        if (cmd.color) { ctx.fillStyle = cmd.color; ctx.fillRect(X, Y, size, size); }
        else if (tiles.ok) ctx.drawImage(tiles.el, f[0] * T, f[1] * T, T, T, X, Y, size, size);
        else { ctx.fillStyle = '#26363a'; ctx.fillRect(X, Y, size, size); }
        if (cmd.mask) ctx.drawImage(shade(cmd.mask), 0, 0, T, T, X, Y, size, size);
        break;
      }
      case 'face': {
        if (!tiles.ok) { ctx.fillStyle = '#3a4656'; ctx.fillRect(X, Y, size, size); break; }
        faces = faces || buildFaces(tiles.el);
        ctx.drawImage(faces, cmd.ends * T, 0, T, T, X, Y, size, size);
        break;
      }
      case 'cap': ctx.drawImage(capTile(cmd.mask, cmd.edge), 0, 0, T, T, X, Y, size, size); break;
      case 'door': {
        // Seen from above (a tileset's flat walls): the tileset's door, else a slab of planks across the gap, swung to
        // one side when open.
        if (env.flat) {
          // The tileset's door for the side it opens on (door_south, a door in the wall face; door_east... a way through
          // the wall top), a locked one's own (door_locked_south...) first, else its plain door. A legend `sprite` with
          // a picture for the side (portcullis_east) comes before all of them.
          const key = [...(cmd.sprite ? [`${cmd.sprite}_${cmd.side}`] : []), ...(cmd.locked ? [`door_locked_${cmd.side}`] : []), `door_${cmd.side}`, cmd.locked ? 'door_locked' : 'door'].find((k) => env.tileProp && env.tileProp(k));
          if (key) { env.prop(ctx, key, X + size / 2, Y + size, S); break; }
          const across = cmd.horizontal, th = size * 0.3;
          const r = cmd.open ? (across ? [X, Y + size / 2 - th / 2, th, size * 0.9] : [X + size / 2 - th / 2, Y, size * 0.9, th])
            : (across ? [X, Y + size / 2 - th / 2, size, th] : [X + size / 2 - th / 2, Y, th, size]);
          ctx.fillStyle = '#2a1a0e'; ctx.fillRect(r[0] - S, r[1] - S, r[2] + 2 * S, r[3] + 2 * S);
          ctx.fillStyle = cmd.locked ? '#5a3e24' : '#7a5232'; ctx.fillRect(r[0], r[1], r[2], r[3]);
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          const n = 4;
          for (let i = 1; i < n; i++) { if (r[2] > r[3]) ctx.fillRect(r[0] + (r[2] * i) / n, r[1], Math.max(1, S / 2), r[3]); else ctx.fillRect(r[0], r[1] + (r[3] * i) / n, r[2], Math.max(1, S / 2)); }
          if (cmd.locked) { ctx.fillStyle = '#9aa0a6'; if (r[2] > r[3]) { ctx.fillRect(r[0] + r[2] * 0.2, r[1], S, r[3]); ctx.fillRect(r[0] + r[2] * 0.8, r[1], S, r[3]); } else { ctx.fillRect(r[0], r[1] + r[3] * 0.2, r[2], S); ctx.fillRect(r[0], r[1] + r[3] * 0.8, r[2], S); } }
          break;
        }
        const feet = Y + size;
        const key = cmd.locked ? 'iron' : 'door';
        if (cmd.horizontal) {
          if (cmd.open) env.prop(ctx, key, X + S, feet, S, { scale: 0.8, squash: 0.28, anchor: 'left' });
          else env.prop(ctx, key, X + size / 2, feet, S, { scale: 0.8 });
        } else if (!cmd.open) env.prop(ctx, key, X + size / 2, feet, S, { scale: 0.8, squash: 0.32 }); // seen edge-on
        break;
      }
      case 'banner': env.prop(ctx, cmd.color ? 'banner_blue' : 'banner_red', X + size / 2, Y + size - S * 1.5, S, { scale: 0.7 }); break;
      case 'stairs': {
        const cx = X + size / 2;
        // A legend `sprite` (a door, a tileset's steps up the wall) is drawn as it is, with no arrow; the stock stairs
        // flip to point up.
        // `door` as a stairs sprite means the doorway picture for its side, as for a door.
        // `none`: nothing drawn (a path running off the edge of the map is its own sign).
        if (cmd.sprite === 'none') break;
        const spr = cmd.sprite === 'door' && env.tileProp && env.tileProp(`door_${cmd.side}`) ? `door_${cmd.side}` : cmd.sprite;
        // `shadow: false` on the legend: no ground shadow (a door decal painted into its ground, EQ-DUNGEONS.md)
        if (spr && env.hasProp(spr)) { env.prop(ctx, spr, cx, Y + size - S * cmd.lift, S, cmd.scale || cmd.noShadow ? { scale: cmd.scale || undefined, noShadow: cmd.noShadow } : undefined); break; }
        env.prop(ctx, 'stairs', cx, Y + size, S, { flipY: cmd.up });
        ctx.fillStyle = 'rgba(255,230,150,0.9)';
        ctx.font = `${S * 6}px "Pixelify Sans", monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(cmd.up ? '▲' : '▼', cx, Y + size / 2);
        break;
      }
      case 'trap': {
        // A tileset map: the trap's picture (its `sprite`, else the spike plate), moving while it is armed (a blade
        // swinging, spikes stabbing up), still once it has sprung or been disarmed (`<sprite>_still`). A pit found but
        // not yet sprung shows faintly (`pit_hint`).
        if (env.flat) {
          const name = cmd.sprite || 'spiketrap';
          const key = cmd.state === 'armed' ? (env.hasProp(name + '_hint') ? name + '_hint' : name) : name + '_still';
          if (env.hasProp(key)) { env.prop(ctx, key, X + size / 2, Y + size, S, { alpha: cmd.state === 'off' ? 0.55 : 1 }); break; }
        }
        const f = env.img('spikes');
        if (cmd.state === 'off') { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(X + S * 3, Y + S * 3, size - S * 6, size - S * 6); }
        else if (f.ok) ctx.drawImage(f.el, cmd.state === 'armed' ? 96 : 0, 0, 32, 29, X + size / 2 - 16 * S * 0.6, Y + size - 29 * S * 0.6 - S, 32 * S * 0.6, 29 * S * 0.6);
        break;
      }
      case 'drop': {
        // A well or a hole: its prop if the place's tileset has one, else a dark mouth with a lip.
        if (cmd.sprite && env.hasProp(cmd.sprite)) { env.prop(ctx, cmd.sprite, X + size / 2, Y + size, S); break; }
        ctx.fillStyle = 'rgba(120,110,90,0.9)'; ctx.beginPath(); ctx.ellipse(X + size / 2, Y + size / 2, size * 0.4, size * 0.3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#05070a'; ctx.beginPath(); ctx.ellipse(X + size / 2, Y + size / 2, size * 0.3, size * 0.21, 0, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'twinkle': {
        // The thing lying there, by its item icon (data/icons.yaml), with a glint over it.
        const d = G.Content && G.Content.world.icons, cell = cmd.good && UI.iconCell ? UI.iconCell(cmd.good) : null, im = d && cell != null ? env.img(d.sheet, true) : null;
        if (im && im.ok) { const z = size * 0.5; ctx.drawImage(im.el, (cell % d.cols) * d.size, Math.floor(cell / d.cols) * d.size, d.size, d.size, X + size / 2 - z / 2, Y + size * 0.62 - z / 2, z, z); }
        env.twinkle(ctx, X + size / 2, Y + size * 0.62, S, env.tick);
        break;
      }
      case 'note': env.prop(ctx, 'scroll', X + size / 2, Y + size - S * 2, S, { scale: 0.5 }); break;
      default: break;
    }
  }

  // ---- Tilesets (data/tilesets.yaml): flat top-down terrain on the dual grid ---------------------------------------------
  // A place with look.tileset is drawn from it instead of the 3/4 walls above. Every square has a terrain (grass, wall,
  // water…). A wang terrain is a 16-tile corner set of itself (upper) over another (lower): each tile sits on a corner
  // between four squares, half a square up and left of the square below-right of it, and is picked by which of those
  // four are this terrain or one listed after it. Plain terrains are an image per square, or a flat colour until the art
  // exists. Ground with `under` (a bridge) is drawn over the terrain it spans.
  const PIXELLAB16 = ['UULU', 'ULUL', 'LULL', 'UULL', 'LUUL', 'ULLL', 'LLLL', 'LLLU', 'ULUU', 'LLUU', 'LLUL', 'LULU', 'UUUU', 'UUUL', 'ULLU', 'LUUU'];
  const tsCache = {};

  // The tileset with its terrains ranked and each wang sheet's corner masks indexed (NW 8, NE 4, SW 2, SE 1).
  function tileset(id) {
    const raw = ((G.Content && G.Content.world.tilesets) || {})[id];
    if (!raw) return null;
    if (tsCache[id] && tsCache[id].raw === raw) return tsCache[id];
    const names = Object.keys(raw.terrains || {});
    const terrains = {};
    names.forEach((n, i) => {
      // `like`: drawn as another terrain is (the same sheet), ranked where it stands (a pyramid's upper tiers).
      const chain = [];
      for (let d = raw.terrains[n]; d && chain.length < 8; d = d.like ? raw.terrains[d.like] : null) chain.unshift(d);
      const t = Object.assign({ name: n, rank: i }, ...chain);
      // A corner sheet's tiles indexed by their corner masks (NW 8, NE 4, SW 2, SE 1).
      const indexSheet = (s) => {
        const cols = s.cols || 4;
        s.index = {};
        s.variants = {};
        (s.corners || PIXELLAB16).forEach((code, k) => {
          const m = [...code].reduce((a, ch, b) => a | (ch === 'U' ? 8 >> b : 0), 0);
          const at = [k % cols, Math.floor(k / cols)];
          // The first tile for a mask is the plain one; later tiles with the same corners are variants (a mosaic).
          if (!(m in s.index)) s.index[m] = at;
          else (s.variants[m] = s.variants[m] || []).push(at);
        });
      };
      if (t.cliff) {
        // A PixelLab cliff set (25 tiles): each tile is [col, row, pattern], the pattern 16 letters, row by row, of the
        // 4x4 squares around its corner (0 lower, 1 upper, 2 the face row, . any).
        t.cliffTiles = t.cliff.map(([cx, cy, pat]) => ({ at: [cx, cy], p: [...pat].map((ch) => (ch === '.' ? -1 : +ch)) }));
      } else if (t.wang) indexSheet(t);
      // `also`: the same terrain drawn over other grounds, a sheet each ({over, wang, cut, corners, vary}): grass over
      // sand (a dune) as well as over water (a shore). Each corner takes the sheet for the ground in its lower quarters.
      // A cliff set's other sheets share its tile layout (`cliff`) unless they give their own.
      t.sheets = [t];
      for (const a of t.also || []) {
        const s = Object.assign({}, a);
        if (t.cliff) s.cliffTiles = s.cliff ? s.cliff.map(([cx, cy, pat]) => ({ at: [cx, cy], p: [...pat].map((ch) => (ch === '.' ? -1 : +ch)) })) : t.cliffTiles;
        else indexSheet(s);
        t.sheets.push(s);
      }
      // `clean` (tools/cleanedge.py): the ground's fill cut to an outline, for its edge on any dry ground listed before it.
      if (t.clean && raw.clean) { t.cleanSheet = { wang: t.clean, cut: t.clean, corners: raw.clean.corners, vary: raw.clean.vary == null ? 0.75 : raw.clean.vary }; indexSheet(t.cleanSheet); }
      terrains[n] = t;
    });
    const out = { id, raw, cell: raw.cell || 16, dir: raw.dir || 'art/worldtiles/', terrains, floor: raw.floor || names[0], wall: raw.wall || 'wall', props: raw.props || {} };
    return (tsCache[id] = out);
  }

  // The terrain name a square is drawn as, and the ground drawn over it (a bridge), if any.
  // `as` (a terrain drawn as another, ART-IMPROVEMENT.md C5: a meadow is the grass with flowers scattered on it): the
  // square is that terrain to every sheet and edge; `d` keeps its own name for its decor.
  function terrainOf(sc, ts, x, y) {
    const r = terrainOf0(sc, ts, x, y), d = ts.terrains[r.t];
    return d && d.as ? Object.assign({}, r, { t: d.as, d: r.t }) : r;
  }
  function terrainOf0(sc, ts, x, y) {
    // Off the map is the tileset's wall, except where the scene says the ground runs on (`outside`: a road leading out).
    let c = x >= 0 && y >= 0 && x < sc.w && y < sc.h ? sc.cell(x, y) : sc.outside ? sc.outside(x, y) : null;
    // Past a wall at the map's edge, that wall runs on (a mountain's upper rings don't drop back to its foot there).
    if (!c && sc.w && sc.h) { const e = sc.cell(Math.max(0, Math.min(sc.w - 1, x)), Math.max(0, Math.min(sc.h - 1, y))); if (e && e.kind === 'wall') c = e; }
    // With `doorsInWall`, a doorway (or a legend square marked `wall: true`, a way out through a gate) is drawn as the
    // wall it stands in, and its door picture laid over it, so the wall runs on unbroken.
    if (c && ts.raw.doorsInWall && (doorLike(c) || (c.def && c.def.wall))) return { t: ts.wall };
    // A riser (ground with `rise`, a pyramid's step) is drawn as the highest terrain beside it: the tier it holds up.
    if (c && c.ground && c.ground.rise) {
      let best = null;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const n = (dx || dy) && x + dx >= 0 && y + dy >= 0 && x + dx < sc.w && y + dy < sc.h ? sc.cell(x + dx, y + dy) : null;
        const tn = n && n.ground && !n.ground.rise && n.kind !== 'wall' && ts.terrains[n.ground.tile];
        if (tn && (!best || tn.rank > best.rank)) best = tn;
      }
      return { t: best ? best.name : ts.floor };
    }
    if (!c || c.kind === 'rock' || (c.kind === 'wall' && !(c.ground && ts.terrains[c.ground.tile]))) return { t: ts.wall };
    let gr = c.ground, over = null;
    if (gr && gr.under) {
      // A bridge whose terrain has a corner sheet (a plank deck) is drawn as that terrain, edges and all.
      const bt = ts.terrains[gr.tile];
      if (bt && bt.wang) return { t: gr.tile };
      over = gr; gr = (G.Explore && G.Explore.groundOf(gr.under)) || null;
    }
    if (!gr) return { t: ts.floor, over };
    return { t: ts.terrains[gr.tile] ? gr.tile : 'color:' + (gr.color || '#555'), over };
  }

  function tdef(ts, name) {
    return ts.terrains[name] || (name.startsWith('color:') ? { name, rank: -1, color: name.slice(6) } : { name, rank: -1, color: '#555' });
  }

  // Commands for squares x0..x1, y0..y1: `base` per square, `corner` per dual-grid corner and wang terrain, `over` for
  // bridges. Pure, like plan().
  function planTiles(sc, ts, x0, y0, x1, y1) {
    at0(sc.worldAt);
    // Each square's terrain once, in a flat array: asked for thousands of times a chunk.
    const AW = x1 - x0 + 17, AH = y1 - y0 + 17, at = new Array(AW * AH), names = new Set();
    const T_ = (x, y) => {
      const i = x - x0 + 8, j = y - y0 + 8;
      if (i < 0 || j < 0 || i >= AW || j >= AH) return terrainOf(sc, ts, x, y);
      return at[j * AW + i] || (at[j * AW + i] = terrainOf(sc, ts, x, y));
    };
    const out = { base: [], corner: [], decor: [], over: [], misfit: sc.misfits ? [] : null };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let t = tdef(ts, T_(x, y).t);
      // A wang terrain's square is covered by its corners; under them lies what it is drawn over. A moving terrain
      // (water with a blend sheet over other water) is its own ground: it moves under its edges' cut corners.
      while (t.wang && !t.anim && t.over && ts.terrains[t.over]) t = ts.terrains[t.over];
      const bp = { x, y, t: t.name };
      // `flip` on a plain ground: mirrored by position where its eight neighbours are the same ground (no corner then
      // lies on it to show a seam).
      if (t.flip && !t.wang) {
        let clear = true;
        for (let dy = -1; dy <= 1 && clear; dy++) for (let dx = -1; dx <= 1; dx++) if (T_(x + dx, y + dy).t !== t.name || T_(x + dx, y + dy).over) { clear = false; break; }
        const f = clear ? (hash(x, y, 17) % 2) | (t.flip === 'hv' && hash(x, y, 19) % 2 ? 2 : 0) : 0;
        if (f) bp.f = f;
      }
      out.base.push(bp);
      const o = T_(x, y).over;
      if (o) {
        // Water to the east or west: the bridge runs north-south. `start`, `end`: the run's first and last squares
        // (north or west first), where a deck lands on the bank.
        // Any water counts (the tileset's `wet` list): a bridge over shallows between two pools of deep water runs across them.
        const liquid = ts.raw.wet || (ts.raw.foam && ts.raw.foam.on) || [];
        const wet = (xx, yy) => { const n = T_(xx, yy); return !n.over && (n.t === T_(x, y).t || liquid.includes(n.t)); };
        const vertical = wet(x - 1, y) || wet(x + 1, y), [dx, dy] = vertical ? [0, 1] : [1, 0];
        out.over.push({ x, y, g: o, vertical, start: !T_(x - dx, y - dy).over, end: !T_(x + dx, y + dy).over });
      }
    }
    // Decor: small pieces scattered over plain squares, so a plain tile need not carry the variety itself. A terrain's
    // `decor` goes on squares whose eight neighbours are the same terrain (clear of every edge); a wall's `faces` go on
    // the face it shows the square south of it, where the wall runs straight on both sides.
    const layers = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const here = T_(x, y), me = here.d || here.t, t = tdef(ts, me), rk = tdef(ts, here.t).rank;
      // `decor` may be a list of layers, each laid over the one before everywhere (soft patches, then tufts, then ferns).
      if (t.decor && !here.over) [].concat(t.decor).forEach((d, li) => {
        // `seam` (6.3 verges): only on a square whose side meets the ground it is laid `over` (a road beside grass), the
        // pieces laid along that side, straddling the join.
        if (d.seam) {
          const sides = [[0, -1], [1, 0], [0, 1], [-1, 0]].filter(([dx, dy]) => {
            const q = T_(x + dx, y + dy);
            return !q.over && (q.d || q.t) === t.over;
          });
          if (sides.length) (layers[li] = layers[li] || []).push(...candidates(d, x, y, 'seam', ts.cell, li * 100, sides));
          return;
        }
        let clear = true;
        // With `edge`, the pieces may also lie where it meets anything drawn under it (ferns spilling onto grass), or,
        // for a terrain drawn `as` another, that other. With `any`, beside any ground (reeds in a strip under a bank).
        const ok = (q) => !q.over && (d.any || (q.d || q.t) === me || (d.edge && (tdef(ts, q.t).rank < rk || (here.d && q.t === here.t))));
        for (let dy = -1; dy <= 1 && clear; dy++) for (let dx = -1; dx <= 1; dx++) if (!ok(T_(x + dx, y + dy))) { clear = false; break; }
        if (clear) scatter(layers[li] = layers[li] || [], d, x, y, 'square', ts.cell, li * 100);
      });
      const n = tdef(ts, T_(x, y - 1).t);
      if (n.faces && t.rank < n.rank && [-1, 1].every((d) => tdef(ts, T_(x + d, y - 1).t).rank >= n.rank && tdef(ts, T_(x + d, y).t).rank < n.rank)) scatter(out.decor, n.faces, x, y, 'face', ts.cell);
    }
    for (const l of layers) if (l) out.decor.push(...l);
    // A wang terrain's upper squares: it and every terrain listed after it, except a raised terrain (a cliff set, or
    // one marked `apart`, a plank deck) over flat ground, and the walls under another cliff set: those draw themselves on top, so fern beds draw nothing
    // under a pyramid and a tier nothing under the walls. Flat ground does count the walls, so it runs on under them
    // (a walkway meets a wall without an edge of water along it).
    // Whether terrain d is built on w (its `over`, or the `over` of what it is built on: a tower on a wall).
    const builtOn = (d, w) => { for (let i = 0, o = d.over; o && i < 6; i++, o = (ts.terrains[o] || {}).over) if (o === w.name) return true; return false; };
    const upOf = (w) => (xx, yy) => {
      const t = T_(xx, yy).t, d = tdef(ts, t);
      if (d.rank < w.rank) return false;
      // A tint over moving water (the sea, a shoal, reeds) lies on its own squares and runs on under a shore, not under
      // other water: two tints that meet fade out into each other.
      if (w.animUnder && t !== w.name && (d.anim || d.animUnder)) return false;
      // A deck (`apart`) is only its own squares and the wall it runs under: it is not the ground under what is listed later.
      if (w.apart && !w.cliffTiles) return t === w.name || (t === ts.wall && !!d.cliffTiles);
      // An `alwaysCut` cliff draws none of its own lower ground: flat ground runs on under it (in a strict tileset only
      // beside a square of that ground), so its cut edge shows the ground beside it, not that ground's bank (the user,
      // 2026-12-15: a dark bank and black water along a chalk cliff's top).
      if (t === w.name || !w.cliffTiles) return t === w.name || t === ts.wall || !(d.cliffTiles || d.apart) || (!w.cliffTiles && !w.apart && !!d.alwaysCut && !!ts.raw.strict);
      // `builtOnly` (a mountain's outer cliff): only the tiers built on it count as its upper ground, not every flat
      // ground listed after it (a caldera's basalt beside the granite).
      if (w.builtOnly) return builtOn(d, w);
      // `solo` (a built wall among a mountain's tiers): no other cliff set counts as its upper ground, only the rock
      // it runs under (underWalls).
      if (w.solo && t !== ts.wall && !builtOn(d, w) && !(d.tops && d.tops.includes(w.name))) return false;
      // `underWalls` (a pyramid built into a wall): a wall square beside this terrain, east or west, is taken as the
      // square beside it, so the tier runs on under the wall's edge, faces and all; the wall's `cut` sheet lies over it.
      // `underWalls: all` takes the squares north and south too (a built wall running into natural rock at its ends).
      if (t === ts.wall && w.underWalls) {
        const sides = w.underWalls === 'all' ? [[-1, 0], [1, 0], [0, -1], [0, 1]] : [[-1, 0], [1, 0]];
        return sides.some(([dx, dy]) => T_(xx + dx, yy + dy).t !== ts.wall && upOf(w)(xx + dx, yy + dy));
      }
      return t !== ts.wall;
    };
    // The wall corners to draw from its cut sheet (the ground cut away): a square of the four round it is a terrain
    // that runs under walls.
    const cutAt = (x, y) => [[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([dx, dy]) => { const d = tdef(ts, T_(x + dx, y + dy).t); return d.underWalls && d.name !== ts.wall; });
    // Of a terrain's sheets (its own and its `also`), the one drawn over the ground most of a corner's lower quarters
    // are (ties: the first listed). `low`: the terrains of those quarters, cliff sets left out (they draw themselves).
    // A ground drawn over another (the jungle trail over the floor) counts for the sheet over that one, less the further
    // down (8 itself, 4 what it is drawn over, 2 the next...), so grass beside a trail takes its floor sheet, not the
    // first (the water shore, whose cut keeps a line of water).
    const overs = (t, o) => { if (t === o) return 8; for (let i = 0, d = ts.terrains[t]; d && d.over && i < 3; i++, d = ts.terrains[d.over]) if (d.over === o) return 4 >> i; return 0; };
    const pickSheet = (w, low) => {
      if (w.sheets.length < 2 || !low.length) return 0;
      let best = 0, bn = -1;
      w.sheets.forEach((s, k) => { const n = low.reduce((a, t) => a + overs(t, s.over), 0); if (n > bn) { bn = n; best = k; } });
      return best;
    };
    // (`tops`: cliff sets a flat ground is the top of, a cenote's limestone round its rim: they count, so its corner
    // there takes the cut sheet and the rim's top shows, not the sheet's own lower ground.)
    const lowOf = (up, x, y, w) => [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].filter(([a, b]) => !up(a, b)).map(([a, b]) => T_(a, b).t).filter((t) => !(ts.terrains[t] || {}).cliffTiles || !!(w && w.tops && w.tops.includes(t)));
    for (const w of Object.values(ts.terrains)) {
      if (!w.wang) continue;
      if (w.cliffTiles) {
        const up = upOf(w), wallCut = w.cut && w.name === ts.wall ? cutAt : null;
        // A cliff's corner over a ground its sheet doesn't draw (forest beside water): the sheet with its lower ground
        // cut away, so what lies there shows, rather than a square of the sheet's own grass.
        // `paints` (a cliff stacked on another, with a sheet drawn over grass): the ground its sheet lays in its lower
        // quarters; anything else there, the cliff below included, takes the cut sheet.
        // `alwaysCut` (a cliff in water): the cut sheet everywhere, so the water drawn there (moving, or the sea's own) shows.
        const pick = (x, y) => {
          const low = lowOf(up, x, y), k = pickSheet(w, low), s = w.sheets[k];
          const under = s.paints ? [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].filter(([a, b]) => !up(a, b)).map(([a, b]) => T_(a, b).t) : low;
          return { s: k, cut: !!((wallCut && wallCut(x, y)) || (s.cut && (s.alwaysCut || under.some((t) => t !== (s.paints || s.over))))) };
        };
        // A flat ground that is this cliff's top (`tops`) is its upper ground but never its face row: no face at its edge.
        const top = (xx, yy) => { const d = tdef(ts, T_(xx, yy).t); return !!(d.tops && d.tops.includes(w.name)); };
        cliffCorners(out, w, up, x0, y0, x1, y1, pick, top);
        continue;
      }
      // `strict` (a tileset of many grounds, the open world's): a flat ground draws a corner only where one of its four
      // squares is that ground, so the sand and the jungle floor ranked between water and grass don't draw their own
      // edge along every grass shore.
      const strict = !!ts.raw.strict && !w.apart;
      if (strict) {   // not on this piece of the map: nothing to draw
        if (!names.size) for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) names.add(T_(x, y).t);
        if (!names.has(w.name)) continue;
      }
      for (let y = y0; y <= y1 + 1; y++) for (let x = x0; x <= x1 + 1; x++) {
        if (strict && T_(x - 1, y - 1).t !== w.name && T_(x, y - 1).t !== w.name && T_(x - 1, y).t !== w.name && T_(x, y).t !== w.name) continue;
        const up = upOf(w);
        // Under a cliff that shows the ground beside it (`alwaysCut`), each square carries on the ground above or below
        // it in this corner, else beside it, so two grounds that meet at its foot or lip don't end in a square cut.
        const under = strict ? (xx, yy) => {
          const cl = (a, b) => { const d = tdef(ts, T_(a, b).t); return !!(d.cliffTiles && d.alwaysCut); };
          if (!cl(xx, yy)) return up(xx, yy);
          const ox = 2 * x - 1 - xx, oy = 2 * y - 1 - yy;
          for (const [a, b] of [[xx, oy], [ox, yy], [ox, oy]]) if (!cl(a, b)) return up(a, b);
          return true;
        } : up;
        const m = (under(x - 1, y - 1) ? 8 : 0) | (under(x, y - 1) ? 4 : 0) | (under(x - 1, y) ? 2 : 0) | (under(x, y) ? 1 : 0);
        if (!m) continue;
        // A moving terrain's own inside is its ground, moving; only its edges are corners.
        if (m === 15 && w.anim) continue;
        // A wall drawn as a slope (a corner set, not a cliff) takes its cut sheet where a built wall runs under it.
        const c = { x, y, t: w.name, m, cut: !!(w.cut && w.name === ts.wall && cutAt(x, y)) };
        // A third ground in a lower quarter (oasis grass, drawn over sand, beside water): the sheet would lay its own
        // lower ground there, so the corner comes from the cut sheet and what lies there shows. Without one it is
        // named (`foreign`) for tools/joins.js. A terrain with sheets over several grounds (`also`) takes the one for
        // the ground there first.
        // `flip` (h or hv): a corner inside the terrain is mirrored by position, so its plain tile doesn't read as a
        // grid. Only where the corners beside it on that axis are inside too: two plain tiles join seamlessly or as a
        // mirror, but a mirrored one beside an edge tile would show a seam.
        if (m === 15 && w.flip) {
          const all = (xa, xb, ya, yb) => { for (let yy = ya; yy <= yb; yy++) for (let xx = xa; xx <= xb; xx++) if (!up(xx, yy)) return false; return true; };
          const f = (hash(x, y, 17) % 2 && all(x - 2, x + 1, y - 1, y) ? 1 : 0) | (w.flip === 'hv' && hash(x, y, 19) % 2 && all(x - 1, x, y - 2, y + 1) ? 2 : 0);
          if (f) c.f = f;
        }
        if (m !== 15 && w.over && !w.apart) {
          const low = lowOf(up, x, y, w);
          // Any dry ground under it, or only cliffs: the clean sheet, which shows what lies there. Water alone keeps the drawn shore.
          if (w.cleanSheet && (!low.length || low.some((t) => !(ts.raw.wet || []).includes(t)))) { c.clean = true; out.corner.push(c); continue; }
          const k = pickSheet(w, low), s = w.sheets[k];
          if (k) c.s = k;
          const odd = low.find((t) => t !== s.over);
          if (odd) { if (s.cut) c.cut = true; else c.foreign = odd; }
        }
        out.corner.push(c);
      }
    }
    return out;
  }

  // Value noise in 0..1, smooth between whole coordinates.
  function noise(x, y) {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const at = (i, j) => (rawHash(i, j, 71) % 1000) / 999, s = (t) => t * t * (3 - 2 * t);
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * s(fx), b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * s(fx);
    return a + (b - a) * s(fy);
  }

  // A cliff set's corners. A wall square with no wall south of it is the face row (2), the rest of the wall is its top
  // (1), so the face hangs from the middle of the wall's last row over the top half of the square in front, as 3/4
  // walls do. Each corner takes the tile whose pattern scores best over the 4x4 squares around it (the middle four
  // count most), since the 25 tiles don't cover every shape.
  // `pick(x, y)`: the sheet ({s, cut}) for a corner (a terrain's `also` sheets share its tile layout unless they give one).
  function cliffCorners(out, w, up, x0, y0, x1, y1, pick, top) {
    const v = (x, y) => (up(x, y) ? (up(x, y + 1) || (top && top(x, y)) ? 1 : 2) : 0);
    for (let y = y0; y <= y1 + 1; y++) for (let x = x0; x <= x1 + 1; x++) {
      const g = [];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.push(v(x - 2 + j, y - 2 + i));
      if (!(g[5] || g[6] || g[9] || g[10])) continue;
      // Its top's own edge (only `tops` squares upper here): the top ground draws it.
      if (top && [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].every(([a, b]) => !up(a, b) || top(a, b))) continue;
      const pk = pick ? pick(x, y) : { s: 0, cut: false }, tiles = (w.sheets[pk.s] || w).cliffTiles || w.cliffTiles;
      // Of tiles that score the same, the one that gets fewer squares wrong: a wall's end tile also scores as much as its
      // straight tile partway along it (one outer square right, one wrong), and drew a lip there. Ties left (a tile and
      // its variants) are broken by position.
      let best = null, bs = -Infinity, bm = 0, ties = 0;
      for (const tl of tiles) {
        let sc = 0, miss = 0;
        for (let k = 0; k < 16; k++) {
          const want = tl.p[k];
          if (want < 0) continue;
          const mid = k === 5 || k === 6 || k === 9 || k === 10;
          sc += g[k] === want ? (mid ? 10 : 1) : mid ? -30 : -1;
          if (g[k] !== want) miss++;
        }
        if (sc > bs || (sc === bs && miss < bm)) { bs = sc; bm = miss; best = tl; ties = 1; }
        else if (sc === bs && miss === bm && hash(x, y, 13 + ties++) % ties === 0) best = tl;
      }
      if (best) out.corner.push(Object.assign({ x, y, t: w.name, at: best.at, cut: pk.cut }, pk.s ? { s: pk.s } : null));
      // A corner no tile fits exactly (some square the tile cares about differs): tools/walls.js lists these.
      if (best && out.misfit) {
        const full = best.p.reduce((a, want, k) => a + (want < 0 ? 0 : k === 5 || k === 6 || k === 9 || k === 10 ? 10 : 1), 0);
        if (bs < full) out.misfit.push({ x, y, t: w.name, at: best.at, g: g.join(''), score: bs, full });
      }
    }
  }

  // Up to ceil(density) pieces on a square, each there at density / that, picked and placed by position. `piece` indexes
  // d.pieces; dx, dy are the piece's offset in art pixels within the square (a face piece sits in d.band: [top, height],
  // measured from the top of the square in front of the wall, so its top is negative).
  // `clump` (squares) scales the density by a smooth noise of that size, none where it is low, so pieces gather in
  // drifts with bare ground between; `spread` (art pixels) lets a piece hang that far over its square's edge.
  // `salt` sets a layer apart (its pieces fall elsewhere than the layer under it).
  // `gap` (art pixels, G4): a piece is left out where its centre lies within that of a piece an earlier square (west,
  // north-west, north, north-east) or this one placed first, so clusters don't pile on each other (a Poisson-disc
  // spacing by rejection; the earlier squares' pieces are recomputed, not stored, so it stays pure).
  function scatter(out, d, x, y, where, cell, salt = 0) {
    const own = candidates(d, x, y, where, cell, salt);
    if (!d.gap || where === 'face') { out.push(...own); return; }
    const g2 = d.gap * d.gap, mid = (p, ox, oy) => [ox * cell + p.dx + p.piece[3] / 2, oy * cell + p.dy + p.piece[4] / 2];
    const prior = [];
    for (const [ox, oy] of [[-1, 0], [-1, -1], [0, -1], [1, -1]]) for (const p of candidates(d, x + ox, y + oy, where, cell, salt)) prior.push(mid(p, ox, oy));
    for (const p of own) {
      const [cx, cy] = mid(p, 0, 0);
      if (prior.some(([px, py]) => (px - cx) * (px - cx) + (py - cy) * (py - cy) < g2)) continue;
      prior.push([cx, cy]); out.push(p);
    }
  }
  function candidates(d, x, y, where, cell, salt, sides) {
    const out = [];
    const pieces = d.pieces || [], tries = Math.max(1, Math.ceil(d.density == null ? 0.4 : d.density));
    if (!pieces.length) return out;
    const dens = (d.density == null ? 0.4 : d.density) * (d.clump ? 3 * Math.max(0, noise((x + HX) / d.clump + salt * 0.37, (y + HY) / d.clump) - 0.35) : 1);
    for (let i = salt; i < salt + tries; i++) {
      if (hash(x, y, 31 + i) % 1000 >= (dens / tries) * 1000) continue;
      // Not the piece the squares to the west and north took first, so the same sprite doesn't stand side by side.
      const pick = (xx, yy) => hash(xx, yy, 41 + i) % pieces.length, near = [pick(x - 1, y), pick(x, y - 1)];
      let k = pick(x, y);
      for (let n = 0; n < 2 && pieces.length > 2 && near.includes(k); n++) k = (k + 1) % pieces.length;
      const pc = pieces[k], m = d.margin == null ? 2 : d.margin;
      // A seam piece: one of the given sides, anywhere along it, its centre `depth` art px either way of the join.
      if (where === 'seam') {
        const [sx, sy] = sides[hash(x, y, 71 + i) % sides.length], dep = d.depth == null ? 10 : d.depth;
        const across = hash(x, y, 61 + i) % (2 * dep + 1) - dep, along = (len) => hash(x, y, 51 + i) % Math.max(1, cell - len + 1);
        const at = (s, len) => (s < 0 ? 0 : cell) - s * across - len / 2;
        const dx = sx ? at(sx, pc[3]) : along(pc[3]), dy = sy ? at(sy, pc[4]) : along(pc[4]);
        out.push({ x, y, piece: pc, dx: Math.round(dx), dy: Math.round(dy), flip: !!d.flip && hash(x, y, 91 + i) % 2 === 1, face: false });
        continue;
      }
      const sp = d.spread || 0, room = (len) => Math.max(0, cell - 2 * m - len + 2 * sp);
      const dx = m - sp + (hash(x, y, 51 + i) % (room(pc[3]) + 1));
      const band = d.band || [0, cell];
      // A face piece's sixth number, if any, is its height on the face (a vine hangs from the lip).
      const dy = where === 'face' ? (pc[5] != null ? pc[5] : band[0] + Math.round((band[1] - pc[4]) / 2)) : m - sp + (hash(x, y, 61 + i) % (room(pc[4]) + 1));
      // `drop` (art pixels) lowers a face piece by up to that much, so a row of vines doesn't hang level; `flip` lets
      // pieces mirror left to right.
      out.push({ x, y, piece: pc, dx, dy: dy + (where === 'face' && d.drop ? hash(x, y, 81 + i) % (d.drop + 1) : 0), flip: !!d.flip && hash(x, y, 91 + i) % 2 === 1, face: where === 'face' });
    }
    return out;
  }

  // env: as paint(), plus imgAt(path) -> {ok, el}.
  function paintTiles(ctx, p, ts, env, kind) {
    at0(env.worldAt);
    const S = env.S, size = T * S, cell = ts.cell;
    if (kind === 'base') {
      const t = tdef(ts, p.t), X = env.ox + p.x * size, Y = env.oy + p.y * size;
      // A moving terrain (lava): the view draws it every frame under the cached ground, so its square is left clear.
      if ((t.anim || t.animUnder) && env.animGround) return;
      const im = t.tile ? env.imgAt(ts.dir + (Array.isArray(t.tile) ? t.tile[hash(p.x, p.y) % t.tile.length] : t.tile)) : null;
      if (im && im.ok && p.f) {
        ctx.save(); ctx.translate(X + (p.f & 1 ? size : 0), Y + (p.f & 2 ? size : 0)); ctx.scale(p.f & 1 ? -1 : 1, p.f & 2 ? -1 : 1);
        ctx.drawImage(im.el, 0, 0, cell, cell, 0, 0, size, size);
        ctx.restore(); return;
      }
      if (im && im.ok) { ctx.drawImage(im.el, 0, 0, cell, cell, X, Y, size, size); return; }
      // Plain ground under a wang set: its all-lower tile.
      const w = Object.values(ts.terrains).flatMap((q) => q.sheets || []).find((q) => q.wang && q.over === p.t && q.index && q.index[0]);
      const wi = w ? env.imgAt(ts.dir + w.wang) : null;
      if (wi && wi.ok) { const [cx, cy] = w.index[0]; ctx.drawImage(wi.el, cx * cell, cy * cell, cell, cell, X, Y, size, size); return; }
      // No art: the colour, laid over the floor at the terrain's alpha (a patch of rubble in the grass).
      if (t.alpha != null && t.alpha < 1 && p.t !== ts.floor) paintTiles(ctx, { x: p.x, y: p.y, t: ts.floor }, ts, env, 'base');
      ctx.save(); ctx.globalAlpha = t.alpha == null ? 1 : t.alpha;
      ctx.fillStyle = t.color || '#555'; ctx.fillRect(X, Y, size, size);
      ctx.restore();
    } else if (kind === 'corner') {
      const t = ts.terrains[p.t], sh = (p.clean && t.cleanSheet) || (p.s && t.sheets && t.sheets[p.s]) || t, X = env.ox + (p.x - 0.5) * size, Y = env.oy + (p.y - 0.5) * size;
      // Over a moving terrain the corner tiles come from `cut`, the sheet with that terrain cut away, so it shows through.
      const overAnim = env.animGround && !t.cliffTiles && sh.cut && ts.terrains[sh.over] && ts.terrains[sh.over].anim;
      const im = env.imgAt(ts.dir + (p.cut || overAnim ? sh.cut : sh.wang)), vs = sh.variants && sh.variants[p.m];
      // A variant at a share `vary` (default 0.25) of the corners that have one, picked by position.
      const vary = sh.vary != null ? sh.vary : t.vary != null ? t.vary : 0.25;
      const at = p.at || (vs && hash(p.x, p.y, 11) % 100 < vary * 100 ? vs[hash(p.x, p.y, 12) % vs.length] : sh.index[p.m]);
      if (im.ok && at && p.f) {
        ctx.save(); ctx.translate(X + (p.f & 1 ? size : 0), Y + (p.f & 2 ? size : 0)); ctx.scale(p.f & 1 ? -1 : 1, p.f & 2 ? -1 : 1);
        ctx.drawImage(im.el, at[0] * cell, at[1] * cell, cell, cell, 0, 0, size, size);
        ctx.restore(); return;
      }
      if (im.ok && at) { ctx.drawImage(im.el, at[0] * cell, at[1] * cell, cell, cell, X, Y, size, size); return; }
      // No art yet: the upper quarters in the terrain's colour.
      ctx.fillStyle = t.color || '#888';
      const hs = size / 2;
      if (p.m & 8) ctx.fillRect(X, Y, hs, hs);
      if (p.m & 4) ctx.fillRect(X + hs, Y, hs, hs);
      if (p.m & 2) ctx.fillRect(X, Y + hs, hs, hs);
      if (p.m & 1) ctx.fillRect(X + hs, Y + hs, hs, hs);
    } else if (kind === 'decor') {
      const k = (T * S) / cell, pc = p.piece, im = env.imgAt(ts.dir + pc[0]);
      if (!im.ok) return;
      const X = env.ox + p.x * size + Math.round(p.dx * k), Y = env.oy + p.y * size + Math.round(p.dy * k), w = pc[3] * k;
      if (!p.flip) { ctx.drawImage(im.el, pc[1], pc[2], pc[3], pc[4], X, Y, w, pc[4] * k); return; }
      ctx.save(); ctx.translate(X + w, Y); ctx.scale(-1, 1);
      ctx.drawImage(im.el, pc[1], pc[2], pc[3], pc[4], 0, 0, w, pc[4] * k);
      ctx.restore();
    } else if (kind === 'over' && ts.terrains[p.g.tile] && ts.terrains[p.g.tile].deck) {
      // A plank deck (`deck: {sheet, tile, start, end}`, each [x, y, w, h] in art pixels, drawn running north-south and
      // turned for a bridge running east-west): the tile on each square, a cap past each end landing on the bank.
      const d = ts.terrains[p.g.tile].deck, im = env.imgAt(ts.dir + d.sheet), k = size / cell;
      if (!im.ok) return;
      const cx = env.ox + (p.x + 0.5) * size, cy = env.oy + (p.y + 0.5) * size;
      const piece = (r, y) => ctx.drawImage(im.el, r[0], r[1], r[2], r[3], Math.round(-r[2] * k / 2), Math.round(y), Math.round(r[2] * k), Math.round(r[3] * k));
      ctx.save(); ctx.translate(cx, cy); if (!p.vertical) ctx.rotate(-Math.PI / 2);
      piece(d.tile, -size / 2);
      if (p.start && d.start) piece(d.start, -size / 2 - d.start[3] * k);
      if (p.end && d.end) piece(d.end, size / 2);
      ctx.restore();
    } else if (kind === 'over') {
      const X = env.ox + p.x * size, Y = env.oy + p.y * size;
      const t = ts.terrains[p.g.tile];
      const im = t && t.tile ? env.imgAt(ts.dir + t.tile) : null;
      ctx.save();
      if (p.vertical) { ctx.translate(X + size / 2, Y + size / 2); ctx.rotate(Math.PI / 2); ctx.translate(-(X + size / 2), -(Y + size / 2)); }
      if (im && im.ok) ctx.drawImage(im.el, 0, 0, cell, cell, X, Y, size, size);
      else {
        // Planks across the square, running the way the bridge goes.
        ctx.fillStyle = p.g.color || '#7a5a36'; ctx.fillRect(X, Y + size * 0.15, size, size * 0.7);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        for (let i = 1; i < 4; i++) ctx.fillRect(X + (size * i) / 4, Y + size * 0.15, Math.max(1, S / 2), size * 0.7);
      }
      ctx.restore();
    }
  }

  // The moving terrain (one with `anim`, lava) to draw under square x, y: its own, or a neighbour's whose edge reaches
  // into it (the corner tiles straddle squares). `own` says the square is that terrain itself.
  function animAt(sc, ts, x, y) {
    at0(sc.worldAt);
    // `animUnder`: a terrain drawn as a tint over another's moving ground (the sea over the lake's water).
    const of = (xx, yy) => { let t = ts.terrains[terrainOf(sc, ts, xx, yy).t]; if (t && !t.anim && t.animUnder) t = ts.terrains[t.animUnder]; return t && t.anim ? t : null; };
    const me = of(x, y);
    if (me) return { t: me, own: true };
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = (dx || dy) && of(x + dx, y + dy); if (n) return { t: n, own: false }; }
    return null;
  }

  UI.Tilemap = { noise, animAt, plan, paint, canon, geometry, solid, doorLike, tileset, planTiles, paintTiles, terrainAt: (sc, ts, x, y) => terrainOf(sc, ts, x, y).t, terrainOwn: (sc, ts, x, y) => { const r = terrainOf(sc, ts, x, y); return r.d || r.t; }, PIXELLAB16, bits: { N, NE, E, SE, S, SW, W, NW } };
})(globalThis.BBB);
