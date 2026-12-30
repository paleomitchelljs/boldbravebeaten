/*
 * MapView: the one top-down view the whole game uses. Exploring and fighting draw the same tiles, props and
 * sprites; only the camera and the overlays differ.
 *
 * A view is a canvas plus a `scene()` function the view calls each frame. A scene is
 *   { cell(x, y) -> Explore.cell-like info, w, h,          the dungeon grid
 *     seen(x, y) -> bool | null (null = show everything), light: {x, y, r} (the party's; null: no fog),
 *     lights: [{x, y, r, ground}] (the place's own), glow: {x, y, r} (the party's flame),
 *     cam: {x, y} (tile the camera centres on) | origin: {x, y} (fixed top-left tile), worldAt: {x, y} (open-world square of 0,0: per-square picks),
 *     actors: [{id, x, y, kind, tint, size, anim, flip, face: {x, y}, alpha, down, bar, ring, tag, label}],
 *     marks: [{x, y, type: 'move'|'late'|'target'|'cast'|'ghost'|'select', text}],
 *     describe(x, y) -> string }
 * Actors are smoothed: give their logical tile and the view walks them there. Tiles are 16 art pixels,
 * drawn at an integer scale. Without Image (Node) nothing is drawn.
 * A scene may name a `tileset` (data/tilesets.yaml, from the place's look): the ground and walls are then drawn flat
 * from it (Tilemap.planTiles) instead of the 3/4 dungeon walls, at the scale its cell size asks for (scaleFor).
 */
(function (G) {
  'use strict';
  const UI = G.UI;
  const { h } = UI;
  const Sprites = UI.Sprites;
  const Tilemap = UI.Tilemap;

  const T = 16;
  const WALK_HOLD = 120;
  const HAS_IMG = typeof Image !== 'undefined';
  const DIR = 'art/worldtiles/';

  // ---- Images and the atlas -----------------------------------------------------------------------
  const imgs = {};
  const redraw = [];
  // A name is a sheet in art/worldtiles; a path (with a slash) is used as it is.
  function img(name) {
    if (imgs[name]) return imgs[name];
    const o = imgs[name] = { ok: false, el: null };
    if (!HAS_IMG) return o;
    o.el = new Image();
    o.el.onload = () => { o.ok = true; };
    o.el.onerror = () => { o.failed = true; };
    o.el.src = name.includes('/') ? name : DIR + name + '.png';
    return o;
  }

  // Dungeon_Tiles.png, in 16px cells (col, row).
  // Props: [image, sx, sy, w, h]; drawn with their feet at the cell's bottom centre.
  const PROPS = {
    door: ['furniture', 134, 283, 20, 41],
    doorway: ['furniture', 32, 276, 32, 48],
    iron: ['furniture', 166, 281, 20, 43],
    bed: ['furniture', 0, 149, 32, 54],
    bed2: ['furniture', 32, 149, 32, 54],
    table: ['furniture', 0, 18, 50, 32],
    banner_red: ['props', 67, 70, 10, 21],
    banner_blue: ['props', 83, 70, 10, 21],
    sarcophagus: ['props', 97, 1, 14, 21],
    coffin: ['props', 113, 2, 14, 20],
    crate: ['objects', 1, 16, 23, 24],
    crates: ['objects', 40, 14, 30, 26],
    urn: ['objects', 76, 16, 24, 24],
    vase: ['objects', 78, 38, 20, 18],
    cauldron: ['objects', 90, 48, 28, 22],
    candelabra: ['objects', 34, 28, 18, 28],
    tomb: ['objects', 6, 52, 24, 22],
    statue: ['objects', 7, 68, 33, 28],
    cross: ['objects', 48, 74, 16, 21],
    grave: ['objects', 62, 76, 18, 19],
    web: ['objects', 108, 8, 20, 23],
    scroll: ['esoteric', 1, 100, 33, 20],
    chest: ['chest', 6, 16, 21, 16],
    chest_open: ['chest', 230, 13, 21, 19],
    gold: ['gold', 33, 5, 30, 40],
    stairs: ['stairs_down', 0, 0, 16, 16],
  };

  // Spell effects (data/fx.yaml; strips in art/fx): a bolt in flight, an impact where it lands, a burst over an area
  // spell, a flame on a burning square. A spell's element picks the colour of its bolt and impact.
  const FX = () => (G.Content && G.Content.world.fx) || null;
  const fxColour = (el) => { const d = FX(); return d ? (d.elems || {})[el] || 'arcane' : null; };
  const fxImgs = {};
  function fxImg(file) {
    if (fxImgs[file]) return fxImgs[file];
    const o = fxImgs[file] = { ok: false, el: null };
    if (!HAS_IMG || !FX()) return o;
    o.el = new Image();
    o.el.onload = () => { o.ok = true; };
    o.el.onerror = () => { o.failed = true; };
    o.el.src = FX().dir + file;
    return o;
  }
  // Frame `i` of a strip whose frames are `w` x `h`, drawn centred on (x, y) at `scale` art pixels to screen pixels.
  function fxFrame(ctx, file, i, w, h, x, y, scale, alpha) {
    const im = fxImg(file);
    if (!im.ok) return false;
    ctx.save(); ctx.imageSmoothingEnabled = false; if (alpha != null) ctx.globalAlpha = alpha;
    ctx.drawImage(im.el, i * w, 0, w, h, Math.round(x - w * scale / 2), Math.round(y - h * scale / 2), w * scale, h * scale);
    ctx.restore();
    return true;
  }

  // Taller walls. A cliff set's face is one square tall (half the wall's last row, half the square in front), shorter
  // than the figures. On a wall at least two squares thick, the face is raised half a square more: its lip and the
  // courses under it are drawn again over the lower half of the wall's last row, so the top recedes and the face
  // stands about a head taller than a person. A tileset with tallFaces: false keeps the short faces, and so does a
  // terrain with lift: false (a low ledge); a wall drawn as a slope (a corner set, not a cliff) has no face to raise.
  let liftScratch = null;
  // A planTiles plan painted: ground, corners, floor decor, bridges, then `lift` (raising the wall faces, which copies
  // them upward), then the pieces hung on the faces, so the lift doesn't copy them a second time.
  function paintPlan(ctx, tp, ts, env, lift) {
    for (const k of ['base', 'corner', 'decor', 'over']) for (const c of tp[k]) if (!(k === 'decor' && c.face)) Tilemap.paintTiles(ctx, c, ts, env, k);
    lift();
    for (const c of tp.decor) if (c.face) Tilemap.paintTiles(ctx, c, ts, env, 'decor');
  }
  // A square of the scene, or past its edge the next place's (else open water north of the edge counted as rock, and a
  // piece of the shore was raised).
  const cellAt = (sc, x, y) => (sc.outside && sc.w && (x < 0 || y < 0 || x >= sc.w || y >= sc.h) && sc.outside(x, y)) || sc.cell(x, y);
  const isSolid = (c) => !!c && (c.kind === 'wall' || c.kind === 'rock' || !!(c.def && c.def.wall));
  function liftFaces(ctx, sc, ts, x0, y0, ox, oy, size) {
    if (typeof document === 'undefined' || !ctx.canvas) return;
    const solid = (x, y) => isSolid(cellAt(sc, x, y));
    const sloped = (x, y) => { const t = ts.terrains[Tilemap.terrainAt(sc, ts, x, y)]; return !!(t && ((t.wang && !t.cliffTiles) || t.lift === false)); };
    const L = Math.max(1, Math.round(size * 6 / 64)), half = Math.round(size / 2);
    if (!liftScratch) liftScratch = document.createElement('canvas');
    if (liftScratch.width !== size || liftScratch.height !== half + L) { liftScratch.width = size; liftScratch.height = half + L; }
    const sx = liftScratch.getContext('2d');
    for (let y = y0 - 1; y <= y0 + 12 + Math.ceil(ctx.canvas.height / size); y++) for (let x = x0 - 1; x <= x0 + 1 + Math.ceil(ctx.canvas.width / size); x++) {
      if (!solid(x, y) || solid(x, y + 1) || !solid(x, y - 1) || sloped(x, y)) continue;
      const X = ox + x * size, Y = oy + y * size;
      if (X + size < 0 || Y + size < 0 || X > ctx.canvas.width || Y > ctx.canvas.height) continue;
      sx.clearRect(0, 0, size, half + L);
      sx.drawImage(ctx.canvas, X, Y + half, size, half + L, 0, 0, size, half + L);
      ctx.drawImage(liftScratch, 0, 0, size, L, X, Y, size, L);
      ctx.drawImage(liftScratch, 0, L, size, half, X, Y + L, size, half);
    }
  }
  // Contact shadow at a cliff's foot (ART-IMPROVEMENT.md R6): a soft dark band on the ground just below each face, which
  // ends half a square into the square in front of the wall's last row. Slopes (corner sets, lift: false) have none.
  // Over water, foam instead (B3, R4).
  function baseShadows(ctx, sc, ts, x0, y0, ox, oy, size) {
    if (!ctx.canvas) return;
    const solid = (x, y) => isSolid(cellAt(sc, x, y));
    const cliff = (x, y) => { const t = ts.terrains[Tilemap.terrainAt(sc, ts, x, y)]; return !!(t && t.cliffTiles && t.lift !== false); };
    const h = Math.round(size * 0.24), half = Math.round(size / 2);
    // Water at a cliff's edge (the tileset's `foam`): a wet dark band at the foot of a face over water and a broken foam
    // line along every side of the cliff that water touches, in place of the dry shadow.
    const fm = ts.raw.foam, wet = (x, y) => !!fm && !solid(x, y) && fm.on.includes(Tilemap.terrainAt(sc, ts, x, y));
    const wetList = ts.raw.wet || (fm && fm.on) || [];
    const fw = Math.max(1, Math.round(size / 32)), seg = Math.max(2, Math.round(size / 16));
    const foam = (X, Y, len, vertical, k) => {
      ctx.fillStyle = `rgba(${fm.color[0]},${fm.color[1]},${fm.color[2]},0.75)`;
      for (let i = 0; i < len; i += seg) {
        if (rawHash(k, i, 23) % 5 === 0) continue;   // gaps, so it reads as foam, not a drawn line
        const n = Math.min(seg, len - i), j = (rawHash(k, i, 29) % 3) - 1;   // a pixel in or out
        if (vertical) ctx.fillRect(X - fw / 2 + j * fw, Y + i, fw, n); else ctx.fillRect(X + i, Y - fw / 2 + j * fw, n, fw);
      }
    };
    for (let y = y0 - 1; y <= y0 + 1 + Math.ceil(ctx.canvas.height / size); y++) for (let x = x0 - 1; x <= x0 + 1 + Math.ceil(ctx.canvas.width / size); x++) {
      if (!solid(x, y) || !cliff(x, y)) continue;
      const X = ox + x * size, Y0 = oy + y * size, Y = oy + (y + 1) * size + half - Math.round(((ts.raw.foot || {})[Tilemap.terrainAt(sc, ts, x, y)] || 0) * size / ts.cell), k = (x + HX) * 7919 + y + HY;
      if (X + size < 0 || Y0 + 2 * size < 0 || X > ctx.canvas.width || Y0 - size > ctx.canvas.height) continue;
      if (fm) {
        const o = Math.round((fm.out || 0) * size);   // the drawn edge lies outside the square's (the sheet's lip)
        if (wet(x - 1, y)) foam(X - o, Y0, size, true, k);
        if (wet(x + 1, y)) foam(X + size + o, Y0, size, true, k + 1);
        if (wet(x, y - 1)) foam(X, Y0 - o, size, false, k + 2);
      }
      if (solid(x, y + 1)) continue;
      // No foam: no dry shadow on water either (its hard top edge, half a square below the face, read as a line).
      if (!fm && wetList.includes(Tilemap.terrainAt(sc, ts, x, y + 1))) continue;
      if (fm && wet(x, y + 1)) {
        const b = Math.round(size * 0.08);
        ctx.fillStyle = `rgba(10,14,18,${fm.wet})`; ctx.fillRect(X, Y - b, size, b);
        foam(X, Y + fw, size, false, k + 3);
        continue;
      }
      const g = ctx.createLinearGradient(0, Y, 0, Y + h);
      g.addColorStop(0, 'rgba(10,12,20,0.30)'); g.addColorStop(1, 'rgba(10,12,20,0)');
      ctx.fillStyle = g; ctx.fillRect(X, Y, size, h);
    }
  }

  // Per-square picks keyed on open-world squares (sc.worldAt, set each frame), as Tilemap's are.
  let HX = 0, HY = 0;
  const hash = (x, y, k) => rawHash(x + HX, y + HY, k);
  const rawHash = (x, y, k) => { let n = (x * 374761393 + y * 668265263 + (k || 0) * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0); };

  // Draw part of a named image; false if it has not loaded yet.
  function blit(ctx, name, sx, sy, sw, sh, dx, dy, dw, dh) {
    const o = img(name);
    if (!o.ok) return false;
    ctx.drawImage(o.el, sx, sy, sw, sh, dx, dy, dw, dh);
    return true;
  }

  const clockNow = () => (typeof performance !== 'undefined' ? performance.now() : 0);

  // A prop by name: the tileset of the place being drawn first (its door replaces the stock one), then the table
  // above, then any tileset's (art drawn at its own cell size, so a 64-px tileset's well is as wide as a square).
  let placeTs = null;
  function propDef(key) {
    const fromTs = (id) => { const ts = Tilemap.tileset(id), p = ts && ts.props[key]; const k = ((G.Content.world.tilesets[id] || {}).propScale || {})[key] || 1; return p ? [ts.dir + p[0], p[1], p[2], p[3], p[4], k * T / ts.cell, p[5], p[6], p[7], p[8], p[9], p[10]] : null; };
    const own = placeTs && fromTs(placeTs);
    if (own) return own;
    if (PROPS[key]) return PROPS[key];
    for (const id of Object.keys((G.Content && G.Content.world.tilesets) || {})) {
      const p = fromTs(id);
      if (p) return p;
    }
    return null;
  }

  // A prop with its feet at (x, y); `fit` shrinks it to a width in art pixels (a door in a 16px cell).
  function prop(ctx, key, x, y, S, opts) {
    const p = propDef(key);
    if (!p) return;
    opts = opts || {};
    const k = (opts.scale || 1) * (p[5] || 1);
    ctx.save();
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    // Flipped upside down about its own middle, so it stays on its square.
    if (opts.flipY) { const mid = y - (p[4] * S * k) / 2; ctx.translate(0, mid); ctx.scale(1, -1); ctx.translate(0, -mid); }
    // squash narrows a prop (a door seen edge-on or swung open); anchor 'left' pins its left edge at x instead of its middle.
    const w = p[3] * S * k * (opts.squash || 1);
    // An animated prop [.., dx, dy, frames, fps] (a waterfall, grass in the wind): its frames side by side from x, each
    // `w` wide, played at fps; `phase` staggers props of one kind so they don't move in step.
    const sx = p[8] > 1 ? p[1] + (Math.floor(clockNow() * (p[9] || 8) / 1000 + (opts.phase || 0)) % p[8]) * p[3] : p[1];
    // Ground shadows, one sun from the north-east (the user's critique, 2026-12-07): a building or wall piece (an offset
    // prop over a square tall) casts one south-west of its front wall, from its foot; a tall free prop (a tree,
    // a lamppost) a soft pool at its foot, set to the west; a short one (a boulder) a tight pool under it.
    const sq = T * S, hpx = p[4] * S * k;
    if (!opts.noShadow && opts.alpha == null && !opts.flipY) {
      if (p[6] != null && hpx > sq * 1.2) {
        // It starts under the wall's foot, darkest there, and fades out: a band of one shade a few pixels below the wall
        // read as a gap, and the house as floating (the user, 2026-12-26).
        const at = Math.round(x - sq / 2 + p[6] * S * k), B = Math.round(y - sq + (p[7] + p[4]) * S * k);
        const L = at + (p[11] ? p[10] * S * k : 0), R = p[11] ? at + p[11] * S * k : at + w;
        const up = 5 * S * k, dy = sq * 0.4, dx = sq * 0.22;
        const g = ctx.createLinearGradient(0, B, 0, B + dy);
        g.addColorStop(0, 'rgba(8,10,18,0.55)'); g.addColorStop(0.18, 'rgba(10,13,22,0.36)'); g.addColorStop(0.6, 'rgba(12,16,26,0.2)'); g.addColorStop(1, 'rgba(12,16,26,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(L, B - up); ctx.lineTo(R, B - up); ctx.lineTo(R, B); ctx.lineTo(R - dx, B + dy); ctx.lineTo(L - dx, B + dy); ctx.lineTo(L, B); ctx.closePath(); ctx.fill();
      } else if (p[6] == null && hpx > sq * 1.25) {
        ctx.fillStyle = 'rgba(12,16,26,0.24)';
        ctx.beginPath(); ctx.ellipse(x - sq * 0.22, y - sq * 0.04, Math.max(sq * 0.3, w * 0.42), sq * 0.17, 0, 0, Math.PI * 2); ctx.fill();
      } else if (p[6] == null && hpx > sq * 0.35) {
        // A short free prop (a boulder, a crate): a tight contact pool under its foot (R6).
        ctx.fillStyle = 'rgba(12,16,26,0.22)';
        ctx.beginPath(); ctx.ellipse(x - sq * 0.06, y - sq * 0.02, Math.max(sq * 0.2, w * 0.46), sq * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // A tileset prop with an offset [.., dx, dy] is laid at that many art pixels from its square's top-left corner (a
    // doorway cut to fit the wall around it) instead of standing on the square's bottom.
    let r;
    if (p[6] != null) r = [Math.round(x - (T * S) / 2 + p[6] * S * k), Math.round(y - T * S + p[7] * S * k)];
    else r = [Math.round(opts.anchor === 'left' ? x : x - w / 2), Math.round(y - p[4] * S * k)];
    blit(ctx, p[0], sx, p[2], p[3], p[4], r[0], r[1], w, p[4] * S * k);
    ctx.restore();
    return { x: r[0], y: r[1], w, h: p[4] * S * k };
  }

  // ---- Standing things (layer 5) ----------------------------------------------------------------------------------
  // Furniture, chests and shrines: solid things with a body, drawn with their feet at the square's bottom.
  function drawObject(ctx, c, X, Y, S, mx, my) {
    const size = T * S, cx = X + size / 2, feet = Y + size;
    const d = c.def || {}, st = c.st || {};
    switch (c.kind) {
      case 'chest': prop(ctx, st.opened ? 'chest_open' : 'chest', cx, feet - S * 1, S); break;
      case 'shrine': prop(ctx, 'statue', cx, feet - S * 1, S, { scale: 0.8 }); break;
      // A building's door in the streets: its sign (`sprite`), if it has one; the party can stand on it.
      case 'enter': if (d.sprite && propDef(d.sprite)) return prop(ctx, d.sprite, cx, feet - S, S); break;
      case 'read': case 'act': case 'prop': {
        const key = d.sprite || 'crate';
        if (key === 'none') break; // the rest of something drawn from another square (a building's footprint)
        // A scattered tree or rock (worldgen `scatter`) stands off its square's middle by a fixed per-square amount, so
        // a grove's trees don't line up in a grid (the user, 2026-12-15).
        const jx = d.scatter ? ((hash(mx || 0, my || 0, 11) % 1000) / 1000 - 0.5) * 0.5 * size : 0;
        const jy = d.scatter ? ((hash(mx || 0, my || 0, 13) % 1000) / 1000 - 0.5) * 0.3 * size : 0;
        if (propDef(key)) return prop(ctx, key, cx + Math.round(jx), feet + Math.round(jy) - S * (d.lift || 1), S, { scale: d.scale || 1, phase: hash(mx || 0, my || 0, 5) % 7 });
        // No art for it yet: a stone block with a dark top, so it reads as something in the way.
        ctx.fillStyle = '#8a7e66'; ctx.fillRect(X + size * 0.18, Y + size * 0.3, size * 0.64, size * 0.6);
        ctx.fillStyle = '#05070a'; ctx.fillRect(X + size * 0.26, Y + size * 0.36, size * 0.48, size * 0.3);
        break;
      }
      default: break;
    }
  }

  function twinkle(ctx, x, y, S, tick) {
    const a = 0.55 + 0.45 * Math.sin(tick / 6);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffe9a0';
    const r = S * 2.2;
    ctx.fillRect(x - S * 0.5, y - r, S, r * 2);
    ctx.fillRect(x - r, y - S * 0.5, r * 2, S);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - S * 0.5, y - S * 0.5, S, S);
    ctx.restore();
  }

  // ---- The view ----------------------------------------------------------------------------------------
  const MARK = {
    move: ['rgba(80,200,230,0.28)', 'rgba(110,225,255,0.9)'],
    late: ['rgba(230,190,80,0.22)', 'rgba(240,205,110,0.9)'],
    target: ['rgba(230,70,60,0.30)', 'rgba(255,110,95,0.95)'],
    cast: ['rgba(190,110,255,0.28)', 'rgba(210,150,255,0.95)'],
    ghost: ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.5)'],
    select: ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.9)'],
    ally: ['rgba(90,220,140,0.25)', 'rgba(120,240,170,0.95)'],
    // Quiet versions for whole areas: where the active character could move, or a spell would land.
    reach: ['rgba(90,200,235,0.09)', 'rgba(120,220,255,0.22)'],
    reachLate: ['rgba(240,205,110,0.07)', 'rgba(240,205,110,0.22)'],
    area: ['rgba(190,110,255,0.20)', 'rgba(210,150,255,0.55)'],
  };
  const QUIET = { reach: 1, reachLate: 1, area: 1 };
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  // An icon from UI.Icons drawn onto the canvas at (cx, cy), `px` screen pixels per bit, on a dark tab.
  function drawIcon(ctx, name, cx, cy, px, color) {
    const rows = (UI.Icons && UI.Icons.BITS[name]) || [];
    const h = rows.length, w = Math.max(0, ...rows.map((r) => r.length));
    const x0 = Math.round(cx - (w * px) / 2), y0 = Math.round(cy - (h * px) / 2);
    ctx.fillStyle = 'rgba(5,8,11,0.82)';
    ctx.fillRect(x0 - px * 2, y0 - px * 2, (w + 4) * px, (h + 4) * px);
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, px * 0.6);
    ctx.strokeRect(x0 - px * 2, y0 - px * 2, (w + 4) * px, (h + 4) * px);
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) {
      if (row[x] !== '#' && row[x] !== '+') continue;
      ctx.globalAlpha = row[x] === '+' ? 0.5 : 1;
      ctx.fillStyle = color; ctx.fillRect(x0 + x * px, y0 + y * px, px, px);
    } });
    ctx.globalAlpha = 1;
  }

  // opts: {cols, rows, scale, scene: () => scene, onCell(x, y, ev), onHover(x, y)}
  function create(opts) {
    const cols = opts.cols || 15, rows = opts.rows || 10, S = opts.scale || 3;
    const canvas = h('canvas', { class: 'mapcanvas', width: cols * T * S, height: rows * T * S, style: { aspectRatio: `${cols} / ${rows}` }, role: 'img', 'aria-label': opts.label || 'Map' });
    const view = { el: canvas, cols, rows, S, cam: null, vis: {}, hover: null, stop: false, tick: 0, last: 0, fx: [] };
    // Short effects, timed from now (+ delay ms): text rising off a figure, a lunge toward a square, a bolt between two figures, a shudder.
    view.popup = (id, text, color, delay) => view.fx.push({ k: 'text', id, text, color: color || '#fff', t0: clock() + (delay || 0), dur: 1300 });
    // A lunge plays the figure's strike frames (its thrust frames with clip 'thrust'); `still` keeps it in its square (a shot).
    view.lunge = (id, tx, ty, delay, still, clip) => view.fx.push({ k: 'lunge', id, tx, ty, still, clip: clip || 'attack', t0: clock() + (delay || 0), dur: 260 });
    // A bolt: a square of colour, an arrow (opts.shape), or (element given, and the effect sheets there) a fireball,
    // frost shard or spark from art/effects with a flash where it lands. opts.dur: its flight in ms.
    // opts.stop: the square (map coordinates) a wall stops it at, short of `to`.
    view.bolt = (from, to, color, delay, el, opts) => {
      const t0 = clock() + (delay || 0), colour = el ? fxColour(el) : null, stop = (opts && opts.stop) || null;
      view.fx.push({ k: 'bolt', from, to, stop, color: color || '#ffe9a0', t0, dur: (opts && opts.dur) || (colour ? 320 : 200), colour, shape: opts && opts.shape });
      if (colour && !stop) view.fx.push({ k: 'flash', id: to, colour, t0: t0 + 320, dur: 300 });
    };
    // An area spell going off over a square (map coordinates).
    view.burst = (x, y, el, delay) => view.fx.push({ k: 'burst', x, y, colour: fxColour(el), t0: clock() + (delay || 0), dur: 860 });
    view.shudder = (id, delay) => view.fx.push({ k: 'shudder', id, t0: clock() + (delay || 0), dur: 300 });
    // A hit: the figure washes red and fades back (longer for a wound).
    // How long (ms) until these figures are still: a walk under way (advance), a blow or a shot not yet played out.
    view.motion = (ids) => ids.reduce((m, id) => Math.max(m, (view.vis[id] || {}).left || 0, ...view.fx.filter((f) => f.id === id && f.k === 'lunge').map((f) => f.t0 + f.dur - clock())), 0);
    view.hurt = (id, delay, wound, color) => view.fx.push({ k: 'hurt', id, t0: clock() + (delay || 0), dur: wound ? 520 : 360, color });
    const scene = () => opts.scene();

    function cellAt(ev) {
      const r = canvas.getBoundingClientRect();
      const px = (ev.clientX - r.left) / (r.width || 1) * canvas.width;
      const py = (ev.clientY - r.top) / (r.height || 1) * canvas.height;
      const ox = view.org ? view.org.x : 0, oy = view.org ? view.org.y : 0;
      return { x: Math.floor(px / (T * S) + ox), y: Math.floor(py / (T * S) + oy) };
    }
    canvas.addEventListener('click', (ev) => { if (!opts.onCell) return; const c = cellAt(ev); opts.onCell(c.x, c.y, ev); });
    // A tap fires a mousemove too, and the outline then stays on the tapped square: none on a touch screen.
    canvas.addEventListener('pointerdown', (ev) => { view.touched = ev.pointerType === 'touch'; });
    canvas.addEventListener('mousemove', (ev) => {
      const c = cellAt(ev);
      if (view.hover && view.hover.x === c.x && view.hover.y === c.y) return;
      view.hover = c;
      const sc = scene();
      const text = sc && sc.describe ? (sc.describe(c.x, c.y) || '') : '';
      // The game's hover card where it is loaded (at the pointer, at once); else the browser's slow title.
      if (UI.showHover) { if (text) UI.showHover(canvas, text, { x: ev.clientX, y: ev.clientY - 14 }); else UI.hideHover(); }
      else canvas.title = text;
      if (opts.onHover) opts.onHover(c.x, c.y);
    });
    canvas.addEventListener('mouseleave', () => { view.hover = null; if (UI.hideHover) UI.hideHover(); });

    // Move the camera and the actors toward where the scene says they are. Returns true while anything moves.
    function advance(sc, dt) {
      let moving = false;
      const W = cols, H = rows;
      const seen = {};
      for (const a of sc.actors || []) {
        seen[a.id] = 1;
        const v = view.vis[a.id] || (view.vis[a.id] = { x: a.x, y: a.y, f: 0, run: false, flip: !!a.flip, dir: a.flip ? 'south-west' : 'south-east' });
        const dx = a.x - v.x, dy = a.y - v.y, d = Math.hypot(dx, dy);
        // Facing: the way it walks; standing, toward `face` (a square) if the scene gives one, else the side `flip` says,
        // else the way it last walked.
        if (d > 0.02) {
          const step = Math.min(d, dt * (a.speed || 7.5));
          v.x += dx / d * step; v.y += dy / d * step;
          if (Math.abs(dx) > 0.05) v.flip = dx < 0;
          v.dir = Sprites.dirOf(dx, dy);
          v.travel = (v.travel || 0) + step;
          v.run = true; v.walked = clockNow(); moving = true;
          v.left = (d - step) / (a.speed || 7.5) * 1000;
        } else {
          // Arrived. A walk along a path pauses a moment at each square before the next step; the walk keeps playing
          // through that pause (WALK_HOLD ms) rather than snapping to the standing pose and back.
          v.x = a.x; v.y = a.y; v.left = 0;
          if (v.run && clockNow() - (v.walked || 0) > WALK_HOLD) v.run = false;
          if (a.flip != null) v.flip = !!a.flip;
          if (a.face && (a.face.x !== a.x || a.face.y !== a.y)) v.dir = Sprites.dirOf(a.face.x - a.x, a.face.y - a.y);
          else if (a.flip != null && /west/.test(v.dir) !== !!a.flip) v.dir = a.flip ? 'south-west' : 'south-east';
        }
      }
      for (const id of Object.keys(view.vis)) if (!seen[id]) delete view.vis[id];
      let tx, ty, follow = false;
      if (sc.origin) { tx = sc.origin.x; ty = sc.origin.y; }
      else {
        // The camera follows the figure standing on its square as it glides (not the square itself, which jumps a
        // whole square each step and made the view surge).
        const on = (sc.actors || []).find((a) => a.x === sc.cam.x && a.y === sc.cam.y), fv = on && view.vis[on.id];
        const cx = fv ? fv.x : sc.cam.x, cy = fv ? fv.y : sc.cam.y;
        follow = fv && view.follow === on.id;
        view.follow = fv ? on.id : null;
        // `margin` {l, r, t, b}: squares past an edge the camera may show (the road running on past a way out).
        const mg = sc.margin || {};
        tx = Math.max(-(mg.l || 0), Math.min(Math.max(0, sc.w - W) + (mg.r || 0), cx + 0.5 - W / 2));
        // One row above the map is allowed: the caps of a top wall stand there.
        ty = Math.max(-Math.max(1, mg.t || 0), Math.min(Math.max(0, sc.h - H) + (mg.b || 0), cy + 0.5 - H / 2));
        if (sc.w < W) tx = (sc.w - W) / 2;
        if (sc.h < H) ty = (sc.h - H) / 2;
      }
      if (!view.org) view.org = { x: tx, y: ty };
      // Following the same figure as last frame, and close by (it is walking): move with it. Otherwise (a new place, a
      // fight's focus passing to someone else) ease across.
      const k = follow && Math.hypot(tx - view.org.x, ty - view.org.y) < 1.5 ? 1 : Math.min(1, dt * 9);
      view.org.x += (tx - view.org.x) * k; view.org.y += (ty - view.org.y) * k;
      if (Math.abs(tx - view.org.x) < 0.01) view.org.x = tx; else moving = true;
      if (Math.abs(ty - view.org.y) < 0.01) view.org.y = ty; else moving = true;
      return moving;
    }

    function drawMarks(ctx, sc, ox, oy) {
      const size = T * S;
      for (const m of sc.marks || []) {
        const col = MARK[m.type] || MARK.select;
        const X = ox + m.x * size, Y = oy + m.y * size;
        if (X < -size || Y < -size || X > canvas.width || Y > canvas.height) continue;
        ctx.fillStyle = col[0];
        ctx.fillRect(X, Y, size, size);
        ctx.strokeStyle = col[1];
        ctx.lineWidth = Math.max(1, S * (QUIET[m.type] ? 0.35 : 0.6));
        if (m.type === 'late' || m.type === 'reachLate') ctx.setLineDash([S * 2, S * 2]);
        ctx.strokeRect(X + S * 0.8, Y + S * 0.8, size - S * 1.6, size - S * 1.6);
        ctx.setLineDash([]);
        if (m.text) {
          ctx.fillStyle = col[1];
          ctx.font = `${S * 5}px "Pixelify Sans", monospace`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(m.text, X + size / 2, Y + size / 2);
        }
      }
    }

    // Ground-level lines through square centres: a path ('dots'), or an aim line from one figure to another.
    // line: { pts: [{x, y}], color, style: 'dots' | 'dash' | 'solid', alpha }
    function drawLines(ctx, sc, ox, oy) {
      const size = T * S;
      const P = (p) => [ox + (p.x + 0.5) * size, oy + (p.y + 0.62) * size];
      for (const L of sc.lines || []) {
        if (!L.pts || L.pts.length < 2) continue;
        ctx.save();
        ctx.globalAlpha = L.alpha == null ? 1 : L.alpha;
        ctx.strokeStyle = L.color; ctx.fillStyle = L.color;
        if (L.style === 'dots') {
          for (let i = 1; i < L.pts.length; i++) {
            const [ax, ay] = P(L.pts[i - 1]), [bx, by] = P(L.pts[i]);
            for (const t of [0.33, 0.66, 1]) { const x = ax + (bx - ax) * t, y = ay + (by - ay) * t; const r = t === 1 ? S * 1.5 : S; ctx.fillRect(Math.round(x - r), Math.round(y - r), r * 2, r * 2); }
          }
        } else {
          ctx.lineWidth = S * 0.8;
          if (L.style === 'dash') ctx.setLineDash([S * 3, S * 2]);
          ctx.beginPath();
          L.pts.forEach((p, i) => { const [x, y] = P(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Corner brackets around a square: what the selected action is aimed at. Pulses gently.
    function drawReticles(ctx, sc, ox, oy, tick) {
      const size = T * S;
      for (const r of sc.reticles || []) {
        const pad = (r.strong ? 0.5 + 0.5 * Math.sin(tick / 2.5) : 0) * S;
        const X = ox + r.x * size - pad, Y = oy + r.y * size - pad, Z = size + pad * 2, L = size * 0.32, w = Math.max(1, S * (r.strong ? 1 : 0.6));
        ctx.save();
        ctx.globalAlpha = r.strong ? 1 : 0.6;
        ctx.fillStyle = r.color;
        for (const [cx, cy, dx, dy] of [[X, Y, 1, 1], [X + Z, Y, -1, 1], [X, Y + Z, 1, -1], [X + Z, Y + Z, -1, -1]]) {
          ctx.fillRect(dx > 0 ? cx : cx - L, dy > 0 ? cy : cy - w, L, w);
          ctx.fillRect(dx > 0 ? cx : cx - w, dy > 0 ? cy : cy - L, w, L);
        }
        ctx.restore();
      }
    }

    // Where a figure is drawn this frame (its walk position plus any lunge or shudder), in squares.
    function offsetOf(id, t) {
      let dx = 0, dy = 0;
      for (const f of view.fx) {
        if (f.id !== id || t < f.t0) continue;
        const p = (t - f.t0) / f.dur;
        if (p > 1) continue;
        if (f.k === 'lunge' && !f.still) { const v = view.vis[id]; if (!v) continue; const ddx = f.tx - v.x, ddy = f.ty - v.y, d = Math.hypot(ddx, ddy) || 1; const k = 0.3 * Math.sin(Math.PI * p); dx += (ddx / d) * k; dy += (ddy / d) * k; }
        if (f.k === 'shudder') dx += Math.sin(p * 28) * 0.07 * (1 - p);
      }
      return [dx, dy];
    }

    // Above the figures: icons over heads, flying bolts, rising text.
    function drawOver(ctx, sc, ox, oy, t) {
      const size = T * S, SS = Math.max(1, S - 1);
      const head = (id) => { const v = view.vis[id]; if (!v) return null; const a = (sc.actors || []).find((q) => q.id === id); const [dx, dy] = offsetOf(id, t); return [ox + (v.x + dx + 0.5) * size, oy + (v.y + dy + 1) * size - S * 1.5 - 31 * SS * ((a && (a.art && Sprites.artReady(a.art) ? a.artSize : a.size)) || 1)]; };
      // Fires burning on squares (a wall of fire): a looping flame standing in each.
      const fl = FX() && FX().flame;
      for (const q of sc.flames || []) if (fl) fxFrame(ctx, fl.file, (Math.floor(t / fl.ms) + q.x * 3 + q.y) % fl.frames, fl.w, fl.h, ox + (q.x + 0.5) * size, oy + (q.y + 1) * size - fl.h * size / 64 / 2, size / 64);
      for (const b of UI.cleanMap ? [] : sc.badges || []) {
        const at = b.id ? head(b.id) : [ox + (b.x + 0.5) * size, oy + b.y * size];
        if (!at) continue;
        drawIcon(ctx, b.icon, at[0], at[1] - S * 7 + Math.sin(view.tick / 3) * S * 0.8, Math.max(1, Math.round(S * 0.75)), b.color);
      }
      for (const f of view.fx) {
        if (t < f.t0) continue;
        const p = (t - f.t0) / f.dur;
        if (p > 1) continue;
        if (f.k === 'flash') {
          const at = head(f.id), d = FX();
          if (!at || !d) continue;
          fxFrame(ctx, `impact-${f.colour}.png`, Math.min(d.impact.frames - 1, Math.floor(p * d.impact.frames)), d.impact.size, d.impact.size, at[0], at[1] + 14 * SS, size / 64);
          continue;
        }
        if (f.k === 'burst') {
          const d = FX();
          if (!d) continue;
          // Fire's own explosion; another colour shows its impact, larger.
          const fire = f.colour === 'fire', b = d.burst;
          if (fire) fxFrame(ctx, b.file, Math.min(b.frames - 1, Math.floor(p * b.frames)), b.size, b.size, ox + (f.x + 0.5) * size, oy + (f.y + 0.5) * size, size * 2.4 / b.size);
          else fxFrame(ctx, `impact-${f.colour}.png`, Math.min(d.impact.frames - 1, Math.floor(p * d.impact.frames)), d.impact.size, d.impact.size, ox + (f.x + 0.5) * size, oy + (f.y + 0.5) * size, size * 2.4 / d.impact.size);
          continue;
        }
        if (f.k === 'bolt') {
          const a = head(f.from), b = f.stop ? [ox + (f.stop.x + 0.5) * size, oy + (f.stop.y + 0.5) * size - 14 * SS] : head(f.to);
          if (!a || !b) continue;
          const x = a[0] + (b[0] - a[0]) * p, y = a[1] + 14 * SS + (b[1] - a[1]) * p;
          const d = FX();
          if (f.colour && d && fxFrame(ctx, `bolt-${f.colour}.png`, Math.floor(t / d.bolt.ms) % d.bolt.frames, d.bolt.size, d.bolt.size, x, y, size / 64)) continue;
          if (f.shape === 'arrow') {
            // Shaft, head and fletching, drawn pointing right and turned to its flight.
            ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
            const L = 6 * S, w = Math.max(1, Math.round(S * 0.6));
            ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(-L, -w, L * 2, w * 2 + 1);
            ctx.fillStyle = '#c9a46a'; ctx.fillRect(-L, -w / 2, L * 2 - S, w);
            ctx.fillStyle = '#e8eef0'; ctx.beginPath(); ctx.moveTo(L + S, 0); ctx.lineTo(L - S * 1.5, -S * 1.3); ctx.lineTo(L - S * 1.5, S * 1.3); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#e04a3a'; ctx.fillRect(-L, -S * 1.2, S * 2, S * 0.8); ctx.fillRect(-L, S * 0.4, S * 2, S * 0.8);
            ctx.restore();
            continue;
          }
          ctx.fillStyle = f.color; ctx.fillRect(Math.round(x - S * 1.5), Math.round(y - S * 1.5), S * 3, S * 3);
          ctx.globalAlpha = 0.4; ctx.fillRect(Math.round(x - (b[0] - a[0]) * 0.06 - S), Math.round(y - (b[1] - a[1]) * 0.06 - S), S * 2, S * 2); ctx.globalAlpha = 1;
        } else if (f.k === 'text') {
          const at = head(f.id);
          if (!at) continue;
          ctx.save();
          ctx.globalAlpha = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
          ctx.font = `bold ${Math.round(S * 6)}px "Pixelify Sans", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
          const y = at[1] - S * 2 - p * size * 0.9;
          ctx.lineWidth = S * 1.4; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(f.text, at[0], y);
          ctx.fillStyle = f.color; ctx.fillText(f.text, at[0], y);
          ctx.restore();
        }
      }
      view.fx = view.fx.filter((f) => t < f.t0 + f.dur);
    }

    // The little z's over a sleeper (decor layer: above the walls, below the figures).
    function drawSleep(ctx, v, ox, oy, S, tick) {
      const size = T * S, SS = Math.max(1, S - 1);
      const x = ox + (v.x + 0.5) * size, y = oy + (v.y + 1) * size - S * 1.5;
      ctx.fillStyle = 'rgba(200,220,255,0.9)'; ctx.font = `${S * 5}px "Pixelify Sans", monospace`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('z', x + 5 * S, y - 20 * SS - (tick % 12) * 0.3 * S); ctx.fillText('z', x + 8 * S, y - 24 * SS - (tick % 12) * 0.3 * S);
    }

    // The tileset's ground and walls change only when the place does or something in it opens (a door, a secret): they
    // are drawn once into chunks of CHUNK squares and each frame copies the chunks in view, instead of planning and
    // painting hundreds of tiles 60 times a second (the user, 2026-11-01: movement lagged on an iPhone). A chunk is
    // painted with a square of margin all round (corner tiles, decor and raised faces reach over their square; the
    // raised faces copy from the square below) and only its inside is copied out. The scene's `tileKey` says when
    // the place's state has changed; a chunk painted while any of its images was still loading is painted again.
    const CHUNK = 8, CHUNKS_KEPT = 28;
    // A party figure hidden by a tall prop drawn after it (a house, a tree) is drawn again over it at this opacity.
    const GHOST = 0.45;
    view.chunks = { key: null, map: new Map() };
    function paintChunk(sc, ts, env, cx, cy, size, old) {
      const cv = old ? old.canvas : document.createElement('canvas');
      cv.width = cv.height = (CHUNK + 2) * size;   // (re)setting the size clears it
      const c2 = cv.getContext('2d');
      c2.imageSmoothingEnabled = false;
      const X0 = cx * CHUNK - 1, Y0 = cy * CHUNK - 1, ox2 = -X0 * size, oy2 = -Y0 * size;
      let loading = false;
      const look = (n) => { const o = img(n); if (!o.ok && !o.failed) loading = true; return o; };
      const env2 = Object.assign({}, env, { ox: ox2, oy: oy2, img: look, imgAt: look });
      const tp = Tilemap.planTiles(sc, ts, X0 - 1, Y0 - 1, X0 + CHUNK + 2, Y0 + CHUNK + 2);
      paintPlan(c2, tp, ts, env2, () => { if (ts.raw.tallFaces !== false) liftFaces(c2, sc, ts, X0, Y0, ox2, oy2, size); baseShadows(c2, sc, ts, X0, Y0, ox2, oy2, size); });
      if (ts.raw.macro) macroVary(c2, sc, ts.raw.macro, X0, Y0, CHUNK + 2, size);
      return { canvas: cv, loading };
    }
    // Large-scale variation (ART-PLAN R3): the ground lighter and darker over several squares, so a wide field of one
    // tile doesn't read as a carpet. Value noise in open-world squares (`scale` squares a cycle, `octaves`), one sample a
    // square, smoothed between squares, laid `soft-light` over what the chunk holds (masked to its pixels, so the moving
    // water under its clear squares is untouched). `amp`: the grey's swing from mid (0.06 = about ±6% value); `warm`:
    // the lighter parts a little warmer, the darker cooler (0 to 1). Tileset key `macro: {scale, amp, octaves, warm}`.
    let macroScratch = null;
    function macroVary(c2, sc, m, X0, Y0, n, size) {
      const wx = sc.worldAt ? sc.worldAt.x : 0, wy = sc.worldAt ? sc.worldAt.y : 0;
      const scale = m.scale || 8, amp = m.amp == null ? 0.06 : m.amp, oct = m.octaves || 2, warm = m.warm || 0;
      if (!macroScratch) macroScratch = { s: document.createElement('canvas'), t: document.createElement('canvas'), u: document.createElement('canvas') };
      const s = macroScratch.s, t = macroScratch.t, k = n + 2;
      s.width = s.height = k;
      const sx = s.getContext('2d'), id = sx.createImageData(k, k);
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
        const x = wx + X0 - 1 + i, y = wy + Y0 - 1 + j;
        let v = 0, a = 1, tot = 0;
        for (let o = 0; o < oct; o++) { v += a * Tilemap.noise(x / (scale / (1 << o)) + o * 17.3, y / (scale / (1 << o)) - o * 9.1); tot += a; a /= 2; }
        const d = (v / tot - 0.5) * 2 * amp, g = 128 + 255 * d, q = (i + j * k) * 4;
        id.data[q] = Math.max(0, Math.min(255, g + 255 * d * warm)); id.data[q + 1] = Math.max(0, Math.min(255, g)); id.data[q + 2] = Math.max(0, Math.min(255, g - 255 * d * warm)); id.data[q + 3] = 255;
      }
      sx.putImageData(id, 0, 0);
      t.width = t.height = n * size;
      const tx = t.getContext('2d');
      tx.imageSmoothingEnabled = true; tx.imageSmoothingQuality = 'high';
      // Sample i sits at the centre of square X0 - 1 + i (canvas x (i - 0.5) * size): shift by one square.
      tx.drawImage(s, 0, 0, k, k, -size, -size, k * size, k * size);
      tx.globalCompositeOperation = 'destination-in';
      // Blended on a solid copy (drawn over itself until its half-clear pixels are full), then given the chunk's own
      // opacity back: blended straight on, a tint over moving water (the sea, a shoal, reeds) came out thicker and greyer.
      const u = macroScratch.u;
      u.width = u.height = n * size;
      const ux = u.getContext('2d');
      ux.drawImage(c2.canvas, 0, 0);
      for (let i = 0; i < 6; i++) ux.drawImage(u, 0, 0);
      tx.drawImage(u, 0, 0);
      ux.globalCompositeOperation = 'soft-light'; ux.drawImage(t, 0, 0);
      ux.globalCompositeOperation = 'destination-in'; ux.drawImage(c2.canvas, 0, 0);
      c2.save(); c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalCompositeOperation = 'copy'; c2.drawImage(u, 0, 0); c2.restore();
    }
    // A new key (another place, a door opened) drops the painted chunks; into the place beside (view.shift) the chunks
    // already painted, past the old edge too, keep, renamed, so a crossing repaints nothing.
    function rekey(key) {
      const cache = view.chunks;
      if (cache.key === key) return;
      cache.key = key;
      if (cache.carry) { cache.map = cache.carry; cache.carry = null; } else cache.map.clear();
    }
    function groundChunks(ctx, sc, ts, env, x0, y0, ox, oy, size) {
      const cache = view.chunks, key = (sc.tileset || '') + '|' + (sc.tileKey != null ? sc.tileKey : '') + '|' + size;
      rekey(key);
      const cx0 = Math.floor((x0 - 1) / CHUNK), cy0 = Math.floor((y0 - 1) / CHUNK);
      const cx1 = Math.floor((x0 + cols) / CHUNK), cy1 = Math.floor((y0 + rows) / CHUNK);
      let painted = false;
      for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
        const k = cx + ',' + cy;
        let ch = cache.map.get(k);
        if (!ch || ch.loading) { ch = paintChunk(sc, ts, env, cx, cy, size, ch); painted = true; }
        cache.map.delete(k); cache.map.set(k, ch);   // most recently used last
        ctx.drawImage(ch.canvas, size, size, CHUNK * size, CHUNK * size, ox + cx * CHUNK * size, oy + cy * CHUNK * size, CHUNK * size, CHUNK * size);
      }
      // A frame that painted nothing paints one chunk of the ring just outside the view, so the camera seldom has to
      // wait for one as it moves on.
      if (!painted) {
        ring: for (let cy = cy0 - 1; cy <= cy1 + 1; cy++) for (let cx = cx0 - 1; cx <= cx1 + 1; cx++) {
          if (cx >= cx0 && cx <= cx1 && cy >= cy0 && cy <= cy1) continue;
          if (cx * CHUNK >= sc.w + 1 || cy * CHUNK >= sc.h + 1 || (cx + 1) * CHUNK < -1 || (cy + 1) * CHUNK < -1) continue;
          const k = cx + ',' + cy;
          if (cache.map.has(k)) continue;
          cache.map.set(k, paintChunk(sc, ts, env, cx, cy, size, null));
          break ring;
        }
      }
      // Keep at least the view and its ring (a wide view needs more than CHUNKS_KEPT; fewer kept, the ring painted one
      // chunk a frame would evict and repaint chunks forever).
      const kept = Math.max(CHUNKS_KEPT, (cx1 - cx0 + 3) * (cy1 - cy0 + 3) + 4);
      while (cache.map.size > kept) cache.map.delete(cache.map.keys().next().value);
    }

    // Moving terrain (a tileset terrain with `anim`, lava): drawn each frame under the cached ground, which leaves those
    // squares clear and draws their edges from a sheet with the terrain cut away. anim: {sheet, size, frames, cols, fps}
    // is one seamless surface `size` art pixels a side (several squares), each square drawing the part under it, so
    // neighbours join. `spurt: [sheet, w, h, frames, fps]`, `every` (seconds): a jet now and then from one square in
    // five well inside it, each square on its own cycle of every to twice that.
    function animKnown(sc, ts) {
      const key = view.chunks.key;
      if (!view.anim || view.anim.key !== key || view.anim.ts !== ts) view.anim = { key, ts, at: new Map(), any: Object.values(ts.terrains).some((t) => t.anim) };
      return view.anim;
    }
    function animGround(ctx, sc, ts, x0, y0, ox, oy, size, now) {
      const A = animKnown(sc, ts);
      if (!A.any) return;
      const cell = ts.cell;
      for (let y = y0 - 1; y <= y0 + rows; y++) for (let x = x0 - 1; x <= x0 + cols; x++) {
        const k = x + ',' + y;
        let a = A.at.get(k);
        if (a === undefined) { a = Tilemap.animAt(sc, ts, x, y); A.at.set(k, a); }
        if (!a) continue;
        const d = a.t.anim, im = img(ts.dir + d.sheet);
        if (!im.ok) { ctx.fillStyle = a.t.color || '#d0461a'; ctx.fillRect(ox + x * size, oy + y * size, size, size); continue; }
        const f = Math.floor((now / 1000) * (d.fps || 8)) % d.frames, cols_ = d.cols || d.frames, n = Math.max(1, Math.round(d.size / cell));
        const sx = (f % cols_) * d.size + (((x % n) + n) % n) * cell, sy = Math.floor(f / cols_) * d.size + (((y % n) + n) % n) * cell;
        ctx.drawImage(im.el, sx, sy, cell, cell, ox + x * size, oy + y * size, size, size);
      }
    }
    function animSpurts(ctx, sc, ts, x0, y0, ox, oy, size, now, shown) {
      const A = view.anim;
      if (!A || !A.any) return;
      const own = (x, y) => { const a = A.at.get(x + ',' + y); return a && a.own; };
      for (let y = y0; y < y0 + rows; y++) for (let x = x0; x < x0 + cols; x++) {
        if (!own(x, y) || !shown[x + ',' + y] || hash(x, y, 17) % 5) continue;
        const a = A.at.get(x + ',' + y), d = a.t.anim, sp = d.spurt;
        if (!sp || !own(x - 1, y) || !own(x + 1, y) || !own(x, y - 1) || !own(x, y + 1)) continue;
        const every = d.every || 10, cycle = every * (1 + (hash(x, y, 18) % 100) / 100), t = (now / 1000 + (hash(x, y, 19) % 1000) / 1000 * cycle) % cycle;
        const f = Math.floor(t * (sp[4] || 12));
        if (f >= sp[3]) continue;
        const im = img(ts.dir + sp[0]);
        if (!im.ok) continue;
        // The sheet's surface line is 8 art pixels up from its foot: put it at the square's middle.
        const k = size / ts.cell, w = sp[1] * k, h = sp[2] * k;
        ctx.drawImage(im.el, f * sp[1], 0, sp[1], sp[2], Math.round(ox + (x + 0.5) * size - w / 2), Math.round(oy + (y + 0.5) * size + 8 * k - h), w, h);
      }
    }

    // How far past the view a prop's anchor square may lie and still be drawn (its art reaches up and sideways).
    const PROP_MARGIN = { x: 4, y: 8 };
    function draw(now) {
      const sc = scene();
      if (!sc) return;
      HX = sc.worldAt ? sc.worldAt.x : 0; HY = sc.worldAt ? sc.worldAt.y : 0;
      const ctx = canvas.getContext('2d');
      const dt = Math.min(0.1, view.last ? (now - view.last) / 1000 : 0.016);
      view.last = now;
      view.tick = Math.floor(now / 90);
      advance(sc, dt);
      const org = view.org;
      const size = T * S;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#080b0d';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const x0 = Math.floor(org.x), y0 = Math.floor(org.y);
      const ox = Math.round(-org.x * size), oy = Math.round(-org.y * size);
      placeTs = sc.tileset || null;
      const env = { worldAt: sc.worldAt, S, ox, oy, tick: view.tick, img, imgAt: img, animGround: HAS_IMG, prop, hasProp: (k) => !!propDef(k), twinkle, flat: !!sc.tileset, tileProp: (k) => !!(placeTs && (Tilemap.tileset(placeTs) || { props: {} }).props[k]) };
      const plan = Tilemap.plan(sc, x0 - 1, y0 - 1, x0 + cols, y0 + rows);
      const ts = sc.tileset ? Tilemap.tileset(sc.tileset) : null;
      if (ts) {
        // The chunks' key decides when moving terrain is looked up again, so it is settled before either is drawn.
        if (HAS_IMG) { const key = (sc.tileset || '') + '|' + (sc.tileKey != null ? sc.tileKey : '') + '|' + size; rekey(key); animGround(ctx, sc, ts, x0, y0, ox, oy, size, now || 0); }
        // Layer 1 from the tileset: ground, the corner tiles of each wang terrain, bridges; then what hasn't been seen
        // is put back in the dark (the corner tiles spill half a square past what is known).
        if (HAS_IMG) groundChunks(ctx, sc, ts, env, x0, y0, ox, oy, size);
        else {
          const tp = Tilemap.planTiles(sc, ts, x0 - 1, y0 - 1, x0 + cols, y0 + rows);
          paintPlan(ctx, tp, ts, env, () => { if (ts.raw.tallFaces !== false) liftFaces(ctx, sc, ts, x0, y0, ox, oy, size); baseShadows(ctx, sc, ts, x0, y0, ox, oy, size); });
        }
        plan.shown = {};
        // Under a light (a dark place) the unseen squares go into the fog layer as a soft mask (below); else each is
        // put back in the dark here.
        const softDark = !!(sc.light && !UI.noFog);
        for (let y = y0 - 1; y <= y0 + rows; y++) for (let x = x0 - 1; x <= x0 + cols; x++) {
          if (!sc.seen || sc.seen(x, y)) { plan.shown[x + ',' + y] = 1; continue; }
          if (softDark) continue;
          ctx.fillStyle = '#080b0d'; ctx.fillRect(ox + x * size, oy + y * size, size, size);
        }
        if (HAS_IMG) animSpurts(ctx, sc, ts, x0, y0, ox, oy, size, now || 0, plan.shown);
        plan.decor = plan.decor.filter((c) => c.t !== 'banner');
      } else {
        // Layer 1: ground, with its edge shading.
        for (const c of plan.ground) Tilemap.paint(ctx, c, env);
      }
      // Move and aim marks lie on the ground, under everything standing: tints, paths and aim lines, target brackets.
      drawMarks(ctx, sc, ox, oy);
      drawLines(ctx, sc, ox, oy);
      drawReticles(ctx, sc, ox, oy, view.tick);
      // Layers 2 and 3: the walls, lower pieces then the upper face and caps (a tileset's walls are already down).
      if (!ts) {
        for (const c of plan.low) Tilemap.paint(ctx, c, env);
        for (const c of plan.high) Tilemap.paint(ctx, c, env);
      }
      // Layer 4: doorways and doors, banners, things on the floor, sleep markers.
      for (const c of plan.decor) Tilemap.paint(ctx, c, env);
      for (const a of sc.actors || []) if (a.sleep && view.vis[a.id]) drawSleep(ctx, view.vis[a.id], ox, oy, S, view.tick);
      // Layer 5: furniture and figures, back to front by their feet.
      const list = [], overhead = [];
      // Mountains as rock masses (the user, 2026-12-15: cliff blocks read as walls with flat tops): a terrain with
      // `massif: {pieces: [sprite, ...], scale: [lo, hi], density, flip}` stands a sprite on its squares (a share, `density`),
      // chosen, sized and set off-centre by a per-square hash, back to front with everything else. No ground shadow (the
      // tiers' own shading carries it) and no mirroring unless `flip` (a mirrored sprite's light comes from the other side).
      const massifAt = (x, y, into) => {
        const t = ts.terrains[Tilemap.terrainOwn(sc, ts, x, y)], m = t && t.massif;
        if (!m || (hash(x, y, 31) % 1000) / 1000 >= (m.density ?? 1)) return;
        const r = (k) => (hash(x, y, k) % 1000) / 1000, [lo, hi] = m.scale || [1, 1];
        into.push({ y: y + 0.98, massif: { x, y, key: m.pieces[hash(x, y, 37) % m.pieces.length], k: lo + (hi - lo) * r(41), jx: (r(43) - 0.5) * 0.5, jy: (r(47) - 0.5) * 0.3, flip: !!m.flip && r(53) < 0.5 } });
      };
      for (const c of plan.ground) {
        const cc = sc.cell(c.x, c.y);
        // A prop with `over: true` hangs overhead (a bridge between two towers): drawn after everyone, who walk beneath.
        // One with `flat: true` lies on the ground (a pyramid's steps): under anyone near it.
        if (['chest', 'shrine', 'prop', 'enter'].includes(cc.kind) || (['read', 'act'].includes(cc.kind) && cc.solid)) (cc.def && cc.def.over ? overhead : list).push({ y: c.y + (cc.def && cc.def.flat ? 0 : 0.99), prop: { c: cc, x: c.x, y: c.y } });
      }
      // Tall and wide props standing just off the view (a house whose front is below the bottom edge, a wide hall
      // anchored past a side): drawn too, so they slide in with the camera instead of popping in.
      for (let y = y0 - 1; y <= y0 + rows + PROP_MARGIN.y; y++) for (let x = x0 - 1 - PROP_MARGIN.x; x <= x0 + cols + PROP_MARGIN.x; x++) {
        if (x >= x0 - 1 && x <= x0 + cols && y <= y0 + rows) continue;
        if (x < 0 || y < 0 || x >= sc.w || y >= sc.h || (sc.seen && !sc.seen(x, y))) continue;
        const cc = sc.cell(x, y);
        if (cc && ['prop', 'enter'].includes(cc.kind)) (cc.def && cc.def.over ? overhead : list).push({ y: y + 0.99, prop: { c: cc, x, y } });
      }
      // Past the map's edge in the open world: the next place's trees and rocks (sc.outside gives its squares).
      // Same reach as the props inside, so a tall one past the edge slides in rather than popping in.
      if (sc.outside && ts) for (let y = y0 - 1; y <= y0 + rows + PROP_MARGIN.y; y++) for (let x = x0 - 1 - PROP_MARGIN.x; x <= x0 + cols + PROP_MARGIN.x; x++) {
        if (x >= 0 && y >= 0 && x < sc.w && y < sc.h) continue;
        const cc = sc.outside(x, y);
        if (cc && (cc.kind === 'prop' || cc.kind === 'enter')) list.push({ y: y + 0.99, prop: { c: cc, x, y } });
      }
      if (ts) for (let y = y0 - 1; y <= y0 + rows + PROP_MARGIN.y; y++) for (let x = x0 - 1 - PROP_MARGIN.x; x <= x0 + cols + PROP_MARGIN.x; x++) {
        // In the open world the next place's mountains stand past the edge too (sc.outside gives their terrain).
        if ((!sc.worldAt && (x < 0 || y < 0 || x >= sc.w || y >= sc.h)) || (sc.seen && !sc.seen(x, y))) continue;
        massifAt(x, y, list);
      }
      for (const a of sc.actors || []) { const v = view.vis[a.id]; list.push({ y: v.y + 1, fig: { a, v } }); }
      list.sort((p, q) => p.y - q.y);
      const party = [];
      for (const it of list) {
        if (it.massif) { const m = it.massif, mx = ox + m.x * size + size / 2 + m.jx * size; ctx.save(); if (m.flip) { ctx.translate(mx, 0); ctx.scale(-1, 1); ctx.translate(-mx, 0); } prop(ctx, m.key, mx, oy + (m.y + 1) * size + m.jy * size, S, { scale: m.k, noShadow: true }); ctx.restore(); continue; }
        if (it.prop) {
          const i = it.prop;
          // A double door is two squares of one location: one sign, on the west square (the critique of 2026-12-07).
          if (i.c.kind === 'enter' && i.c.def && i.c.def.location) { const wx = i.x - 1, wc = wx >= 0 && i.y >= 0 && wx < sc.w && i.y < sc.h ? sc.cell(wx, i.y) : sc.outside && sc.outside(wx, i.y); if (wc && wc.kind === 'enter' && wc.def && wc.def.location === i.c.def.location) continue; }
          const r = drawObject(ctx, i.c, ox + i.x * size, oy + i.y * size, S, i.x, i.y);
          // Roof fade (ART-PLAN H5): a tall thing drawn over a party figure it hides; the figure is drawn again, faint,
          // on top once the rest is down.
          if (r && r.h > size * 1.2) for (const f of party) if (!f.ghost && r.x < f.x1 && r.x + r.w > f.x0 && r.y < f.y1 && r.y + r.h > f.y0) f.ghost = true;
          continue;
        }
        const [dx, dy] = offsetOf(it.fig.a.id, clock());
        const fv = dx || dy ? { x: it.fig.v.x + dx, y: it.fig.v.y + dy, run: it.fig.v.run, travel: it.fig.v.travel, flip: it.fig.v.flip, dir: it.fig.v.dir } : it.fig.v;
        drawActor(ctx, it.fig.a, fv, ox, oy, S, view.tick);
        if (it.fig.a.tag === 'party') party.push({ a: it.fig.a, v: fv, x0: ox + (fv.x + 0.2) * size, x1: ox + (fv.x + 0.8) * size, y0: oy + (fv.y - 0.3) * size, y1: oy + (fv.y + 0.9) * size });
      }
      for (const f of party) if (f.ghost) drawActor(ctx, Object.assign({}, f.a, { alpha: GHOST, ring: null }), f.v, ox, oy, S, view.tick);
      for (const it of overhead) { const i = it.prop; drawObject(ctx, i.c, ox + i.x * size, oy + i.y * size, S, i.x, i.y); }
      // Fog: unlit squares fade; what has been seen but is out of the light is dim. One radial gradient round the
      // light, so the falloff has no square steps (it was filled square by square: bands a square wide). UI.noFog
      // (tools/shot.sh) leaves the map fully lit.
      // The hour's light (the art pass, 2026-12-07): one multiply over everything drawn so far, ground, props and
      // figures alike, so they stay one picture. sc.ambient = [r, g, b, strength, lift r, g, b, a] (Calendar.tint).
      const amb = sc.ambient;
      if (amb && amb[3] > 0) {
        const mix = (v) => Math.round(255 + (v - 255) * amb[3]);
        ctx.save(); ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = `rgb(${mix(amb[0])},${mix(amb[1])},${mix(amb[2])})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
      // The lift (dusk, night): a faint screen after the multiply, so dark water and rock keep their detail.
      if (amb && amb[7] > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(${amb[4] | 0},${amb[5] | 0},${amb[6] | 0},${amb[7]})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
      // Light and vision: the dark (slate, not black, so an edge reads as distance and haze, not a hole) over all but
      // the party's light and the place's own lights, each a soft hole cut in one fog layer. Outdoors sc.light is null:
      // no circle, the hour's tint alone.
      if (sc.light && !UI.noFog) {
        const fog = view.fog || (view.fog = document.createElement('canvas'));
        if (fog.width !== canvas.width || fog.height !== canvas.height) { fog.width = canvas.width; fog.height = canvas.height; }
        const f = fog.getContext('2d');
        f.globalCompositeOperation = 'source-over';
        f.clearRect(0, 0, fog.width, fog.height);
        f.fillStyle = 'rgba(14,22,28,0.72)';
        f.fillRect(0, 0, fog.width, fog.height);
        f.globalCompositeOperation = 'destination-out';
        const hole = (L, r0, r1) => {
          const cx = ox + (L.x + 0.5) * size, cy = oy + (L.y + 0.5) * size;
          if (cx + r1 < 0 || cy + r1 < 0 || cx - r1 > fog.width || cy - r1 > fog.height) return;
          const g = f.createRadialGradient(cx, cy, r0, cx, cy, r1);
          g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          f.fillStyle = g; f.fillRect(cx - r1, cy - r1, 2 * r1, 2 * r1);
        };
        const L = sc.light;
        hole(L, L.r * 0.45 * size, (L.r * 0.45 + 0.72 * L.r * 1.1) * size);
        for (const M of sc.lights || []) hole(M, M.r * 0.6 * size, (M.r + 0.8) * size);
        // What has never been seen: near-opaque dark from a mask a pixel a square, scaled up smoothly and blurred, so
        // the dark closes round the light in a soft edge, not in black squares (the user, 2026-12-12).
        // The blurred picture is kept until the view's squares, the scale or what has been seen change.
        if (sc.seen) {
          const mw = cols + 4, mh = rows + 4;
          let bits = '';
          for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) bits += sc.seen(x0 - 2 + x, y0 - 2 + y) ? '1' : '0';
          const key = x0 + ',' + y0 + ',' + size + ',' + mw + ',' + mh + ',' + bits, D = view.dark || (view.dark = {});
          if (D.key !== key) {
            const mk = D.mask || (D.mask = document.createElement('canvas'));
            mk.width = mw; mk.height = mh;
            const g = mk.getContext('2d');
            g.clearRect(0, 0, mw, mh); g.fillStyle = 'rgba(8,12,15,0.98)';
            for (let i = 0; i < mw * mh; i++) if (bits[i] === '0') g.fillRect(i % mw, Math.floor(i / mw), 1, 1);
            const big = D.big || (D.big = document.createElement('canvas'));
            big.width = mw * size; big.height = mh * size;
            const b = big.getContext('2d');
            b.clearRect(0, 0, big.width, big.height);
            b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high'; b.filter = `blur(${Math.round(size * 0.3)}px)`;
            b.drawImage(mk, 0, 0, mw, mh, 0, 0, big.width, big.height);
            D.key = key;
          }
          f.globalCompositeOperation = 'source-over';
          f.drawImage(D.big, ox + (x0 - 2) * size, oy + (y0 - 2) * size);
        }
        ctx.drawImage(fog, 0, 0);
      }
      // A flame's warm glow: round the party where the hour's light is dim (night, dusk, under ground), and round each
      // of the place's lights.
      const warm = (L, r, a) => {
        const cx = ox + (L.x + 0.5) * size, cy = oy + (L.y + 0.5) * size;
        if (cx + r < 0 || cy + r < 0 || cx - r > canvas.width || cy - r > canvas.height) return;
        const t = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        t.addColorStop(0, `rgba(255,190,110,${a})`); t.addColorStop(1, 'rgba(255,190,110,0)');
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = t;
        ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
        ctx.restore();
      };
      if (sc.glow && !UI.noFog && sc.glow.r > 1 && (!amb || amb[3] >= 0.2)) warm(sc.glow, sc.glow.r * 0.45 * 1.4 * size + size, 0.10);
      if (sc.light && !UI.noFog) for (const M of sc.lights || []) if (!M.ground && (!sc.seen || sc.seen(M.x, M.y))) warm(M, (M.r * 0.6 + 0.6) * size, 0.08);
      // Icons over heads, bolts in flight and rising numbers sit above everything on the map.
      drawOver(ctx, sc, ox, oy, clock());
      // Hover outline.
      if (view.hover && sc.hoverable !== false && !(sc.self && sc.self.x === view.hover.x && sc.self.y === view.hover.y) && !view.touched) {
        const X = ox + view.hover.x * size, Y = oy + view.hover.y * size;
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = Math.max(1, S * 0.5);
        ctx.strokeRect(X + 0.5, Y + 0.5, size - 1, size - 1);
      }
      // Until what this view has asked for has loaded (or failed), it stays dark: no flat-colour tiles, no stand-in
      // figures flashing up before the art (at most 3 s).
      if (!view.ready) {
        view.firstDraw = view.firstDraw || now || 1;
        const waiting = Object.values(imgs).some((o) => o.el && !o.ok && !o.failed) || (sc.actors || []).some((a) => Sprites.pending(a));
        if (waiting && (now || 0) - view.firstDraw < 3000) { ctx.fillStyle = '#080b0d'; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }
        view.ready = true;
      }
      // Vignette.
      const g = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.height * 0.45, canvas.width / 2, canvas.height / 2, canvas.width * 0.7);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    function drawActor(ctx, a, v, ox, oy, S, tick) {
      const size = T * S;
      const x = ox + (v.x + 0.5) * size, y = oy + (v.y + 1) * size - S * 1.5;
      const idleFrame = Math.floor(tick / 2) + (a.phase || 0);
      const moving = v.run || (a.art && Sprites.floats(a.art));
      // In a fight (`a.fight`) a figure whose art has a `leap` clip hops when it moves; exploring, it walks.
      const anim = moving ? (v.run && a.fight && a.art && Sprites.hasClip(a.art, 'leap') ? 'leap' : 'run') : 'idle';
      const frame = v.run ? tick : moving ? tick + (a.phase || 0) : idleFrame;
      if (a.ring) {
        ctx.strokeStyle = a.ring; ctx.lineWidth = Math.max(2, S * 0.8);
        ctx.beginPath(); ctx.ellipse(x, y - S * 1.2, 7 * S, 3 * S, 0, 0, Math.PI * 2); ctx.stroke();
      }
      // Figures are drawn a notch smaller than the tiles so they stand a tile and a half tall, not two.
      const SS = Math.max(1, S - 1);
      // Creature art (data/art.yaml) where it is there: its attack frames while a lunge is under way.
      const lunge = view.fx.find((f) => f.k === 'lunge' && f.id === a.id && clock() >= f.t0 && clock() < f.t0 + f.dur + 140);
      const lunging = !!lunge, progress = lunge ? (clock() - lunge.t0) / (lunge.dur + 140) : null;  // how far through the blow
      // A fallen figure lies on its side, unless its art has a death picture.
      const dead = a.down && a.art && Sprites.hasClip(a.art, 'death');
      // Knocked down (prone, still fighting) lies on the ground too, but keeps its bars.
      const rot = (a.down || a.prone) && !dead ? (v.flip ? -1.45 : 1.45) : 0;
      if (a.art) { Sprites.warm(a.art); if (a.bar != null) Sprites.warm(a.art, true); }
      // A floating figure bobs (F20): a slow sine, a few art pixels, its shadow left on the ground.
      const lift = a.art && !a.down && Sprites.floats(a.art) ? S * (2.5 + 1.5 * Math.sin(clock() / 520 + (a.phase || 0))) : 0;
      const art = a.art && Sprites.drawArt(ctx, a.art, dead ? 'death' : lunging ? lunge.clip : anim, frame, x, y, size, { flip: v.flip, dir: v.dir, tint: a.artTint, alpha: a.alpha, artScale: a.artScale, rot, progress, travel: v.run ? v.travel : null, shadow: !a.down, hold: view.vis[a.id], lift });
      if (art) a = Object.assign({}, a, { size: a.artSize || a.size });
      // Art still loading (all of it, or the picture for this direction or frame): nothing for a moment, never the
      // stand-in.
      if (!art && a.art && (Sprites.pending(a) || Sprites.ownArt(a))) return;
      const ok = art || Sprites.draw(ctx, a.kind, anim, frame, x, y, SS, { flip: v.flip, tint: a.tint, alpha: a.alpha, size: a.size || 1, rot, shadow: !a.down });
      // A hit: the same figure again, washed red and added on top (it glows), fading.
      const now = clock(), hit = view.fx.find((f) => f.k === 'hurt' && f.id === a.id && now >= f.t0 && now < f.t0 + f.dur);
      if (hit && ok) {
        const fade = (1 - (now - hit.t0) / hit.dur) * 0.85 * (a.alpha == null ? 1 : a.alpha);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const wash = hit.color || '#ff2a1a';
        if (art) Sprites.drawArt(ctx, a.art, lunging ? lunge.clip : anim, frame, x, y, size, { flip: v.flip, dir: v.dir, tint: wash, alpha: fade, artScale: a.artScale, rot, progress, lift, shadow: false });
        else Sprites.draw(ctx, a.kind, anim, frame, x, y, SS, { flip: v.flip, tint: wash, alpha: fade, size: a.size || 1, rot });
        ctx.restore();
      }
      if (!ok) { ctx.fillStyle = a.tag === 'enemy' ? '#c0504a' : '#5aa0d0'; ctx.fillRect(x - 5 * S, y - 20 * S, 10 * S, 20 * S); }
      if (a.bar && !a.down && !UI.cleanMap) {
        const w = 16 * S * (a.size ? Math.max(0.75, Math.min(1.2, a.size)) : 1), bx = x - w / 2, by = y - 31 * SS * (a.size || 1) - 2 * S;
        ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(bx - S * 0.5, by - S * 0.5, w + S, S * 2.6);
        ctx.fillStyle = a.tag === 'enemy' ? '#d2584c' : '#66c27c';
        ctx.fillRect(bx, by, w * Math.max(0, Math.min(1, a.bar)), S * 1.6);
        // Wounds: boxes filled, a red bar under it (a full one is down).
        if (a.hurt > 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(bx - S * 0.5, by + S * 2, w + S, S * 2.1);
          ctx.fillStyle = a.hurt >= 0.66 ? '#ff3b30' : a.hurt >= 0.33 ? '#ff8a3d' : '#ffc857';
          ctx.fillRect(bx, by + S * 2.5, w * Math.min(1, a.hurt), S * 1.1);
        }
      }
      if (a.label) {
        ctx.fillStyle = '#fff'; ctx.font = `${S * 4.5}px "Pixelify Sans", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = S;
        ctx.strokeText(a.label, x, y + 5 * S); ctx.fillText(a.label, x, y + 5 * S);
      }
    }

    view.draw = draw;
    view.start = () => {
      if (!HAS_IMG || typeof requestAnimationFrame === 'undefined') { draw(0); return; }
      const loop = (now) => {
        if (view.stop) return;
        if (!canvas.isConnected) { if (view._seen) { view.stop = true; return; } } else view._seen = true;
        try { draw(now); } catch (e) { console.error(e); view.stop = true; return; }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    };
    view.destroy = () => { view.stop = true; };
    // Into the place beside this one (the open world): every figure and the camera moved by (dx, dy) squares, so the
    // walk goes on without a jump (the user, 2026-12-12: figures froze and reshuffled at each crossing).
    view.shift = (dx, dy) => {
      for (const v of Object.values(view.vis)) { v.x += dx; v.y += dy; }
      if (view.org) { view.org.x += dx; view.org.y += dy; }
      view.fx = [];
      // Painted ground: the next place's squares are the old ones moved by whole chunks (places are multiples of CHUNK).
      if (dx % CHUNK === 0 && dy % CHUNK === 0) {
        const m = new Map();
        for (const [k, ch] of view.chunks.map) { if (ch.loading) continue; const [cx, cy] = k.split(',').map(Number); m.set((cx + dx / CHUNK) + ',' + (cy + dy / CHUNK), ch); }
        view.chunks.carry = m;
      }
    };
    return view;
  }

  // Warm the images so the first frame is not bare.
  function preload() { for (const n of ['tiles', 'furniture', 'props', 'objects', 'esoteric', 'chest', 'gold', 'stairs_down', 'spikes']) img(n); for (const s2 of ['Fire', 'Water', 'Green', 'Purple']) fxImg(s2); Sprites.preload(); }

  // The scale a place's map is drawn at: its tileset's cell over the 16-px grid (64-px tiles: 4), else `fallback`.
  function scaleFor(placeId, fallback) {
    const p = placeId && G.Content.world.places[placeId];
    const ts = p && p.look && p.look.tileset ? Tilemap.tileset(p.look.tileset) : null;
    return ts ? Math.max(1, Math.round(ts.cell / T)) : fallback || 3;
  }

  UI.MapView = { T, create, preload, PROPS, img, prop, propDef, scaleFor };
})(globalThis.BBB);
