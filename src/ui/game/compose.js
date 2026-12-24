/*
 * Compose (docs/world/ART-PLAN.md R2, a pilot): flat ground drawn from each ground's own plain tiles, its borders from
 * a noise field in open-world squares instead of corner sheets. Any two grounds meet without a sheet for the pair, and
 * a border wanders across squares instead of stepping along them.
 *   Each 2 x 2 block of art pixels looks up the square under a displaced point: the point moved by two value-noise
 *   fields (`amp` squares over ~1.7 squares, `fine` over ~0.45). That square's ground, if flat, gives the colour: its
 *   plain tile (or a variant, by the tileset's `vary`) at the pixel's open-world position, so the texture runs on
 *   across squares and borders. A block whose square has a neighbour that is not flat ground (water, a cliff, a wall,
 *   a deck), or whose looked-up square is not, keeps what the corner sheets drew. `lip`: the higher-ranked side of a border darkened by that
 *   factor for one block (a contact shade, not an outline).
 * Tileset key: `compose: {amp, fine, lip, keep}` (or `true` for the defaults); `keep`: grounds left to their sheets
 * (roads and paving keep straight edges; `pave-*` matches a prefix). Drawn into a ground chunk after its base and
 * corners, before decor.
 */
(function (G) {
  'use strict';
  const UI = G.UI;
  const Tm = () => UI.Tilemap;
  const tiles = new Map();   // terrain name -> {w, tiles: [Uint8ClampedArray 64x64 RGBA], vary}

  // A flat ground's plain tiles (its sheet's all-upper tile and variants), read once the image is in.
  function plainOf(ts, t, env) {
    const key = ts.id + '|' + t.name;
    if (tiles.has(key)) return tiles.get(key);
    if (!t.wang || !t.index || !t.index[15]) return null;
    const im = env.imgAt(ts.dir + t.wang);
    if (!im || !im.ok) return undefined;   // loading
    const c = ts.cell, cv = document.createElement('canvas');
    cv.width = im.el.width; cv.height = im.el.height;
    const cx = cv.getContext('2d');
    cx.drawImage(im.el, 0, 0);
    const at = [t.index[15], ...((t.variants && t.variants[15]) || [])];
    const out = { c, vary: t.vary == null ? 0.25 : t.vary, tiles: at.map(([i, j]) => cx.getImageData(i * c, j * c, c, c).data) };
    tiles.set(key, out);
    return out;
  }

  function flat(ts, name) {
    const t = ts.terrains[name], keep = ts.raw.compose && ts.raw.compose.keep;
    if (keep && keep.some((k) => (k.endsWith('*') ? name.startsWith(k.slice(0, -1)) : name === k))) return null;
    if (!t || !t.wang || t.anim || t.animUnder || t.cliffTiles || t.apart || t.alwaysCut || t.lift) return null;
    if (name === ts.wall || /^wall_|^terr-|^fort$/.test(name)) return null;
    return t;
  }

  // c2: the chunk's context; its pixel 0 is square X0; n squares a side at `size` px a square.
  function paint(c2, sc, ts, X0, Y0, n, size, env) {
    const opt = ts.raw.compose === true ? {} : ts.raw.compose;
    const amp = opt.amp == null ? 0.45 : opt.amp, fine = opt.fine == null ? 0.15 : opt.fine, lip = opt.lip == null ? 0.86 : opt.lip;
    const wx = sc.worldAt ? sc.worldAt.x : 0, wy = sc.worldAt ? sc.worldAt.y : 0;
    const noise = Tm().noise, B = 2, W = n * size, nb = Math.ceil(W / B);
    const tcache = new Map();
    const tAt = (x, y) => { const k = x + ',' + y; let v = tcache.get(k); if (v === undefined) { v = Tm().terrainAt(sc, ts, x, y); tcache.set(k, v); } return v; };
    // A square is composed only when it and its eight neighbours are flat ground: next to water, a cliff or a wall the
    // corner sheets keep their shore, lip and foot.
    const clr = new Map();
    const clear = (x, y) => { const k = x + ',' + y; let v = clr.get(k); if (v === undefined) { v = true; for (let dy = -1; dy <= 1 && v; dy++) for (let dx = -1; dx <= 1; dx++) if (!flat(ts, tAt(x + dx, y + dy))) { v = false; break; } clr.set(k, v); } return v; };
    // Block ids: the looked-up ground's name (or null: keep the drawn pixels).
    const ids = new Array(nb * nb), sq = new Int32Array(nb * nb * 2);
    for (let j = 0; j < nb; j++) for (let i = 0; i < nb; i++) {
      const px = X0 + ((i + 0.5) * B) / size, py = Y0 + ((j + 0.5) * B) / size;   // in the place's squares
      const gx = px + wx, gy = py + wy;
      const dx = (noise(gx / 1.7, gy / 1.7) - 0.5) * 2 * amp + (noise(gx / 0.45 + 31.7, gy / 0.45) - 0.5) * 2 * fine;
      const dy = (noise(gx / 1.7 + 57.1, gy / 1.7 - 13.3) - 0.5) * 2 * amp + (noise(gx / 0.45 - 7.9, gy / 0.45 + 41.2) - 0.5) * 2 * fine;
      const ox = Math.floor(px), oy = Math.floor(py), lx = Math.floor(px + dx), ly = Math.floor(py + dy);
      const got = tAt(lx, ly);
      const k = j * nb + i;
      ids[k] = flat(ts, got) && clear(ox, oy) ? got : null;
      // Variants by the block's own square: they are seamless on the square grid (tools/plainvar.py keeps the ring).
      sq[k * 2] = ox; sq[k * 2 + 1] = oy;
    }
    const img = c2.getImageData(0, 0, W, W), d = img.data, art = ts.cell / size;
    for (let j = 0; j < nb; j++) for (let i = 0; i < nb; i++) {
      const k = j * nb + i, name = ids[k];
      if (!name) continue;
      const t = ts.terrains[name], p = plainOf(ts, t, env);
      if (!p) continue;
      const lx = sq[k * 2], ly = sq[k * 2 + 1];
      const r = ((Math.imul(lx + wx, 374761393) + Math.imul(ly + wy, 668265263)) >>> 0) % 1000 / 1000;
      const ti = p.tiles.length > 1 && r < p.vary ? 1 + (Math.imul(lx + wx, 2654435761) >>> 0) % (p.tiles.length - 1) : 0;
      const tile = p.tiles[ti];
      // Lip: a border block on the higher-ranked side.
      let f = 1;
      if (lip < 1) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ii = i + a, jj = j + b;
        if (ii < 0 || jj < 0 || ii >= nb || jj >= nb) continue;
        const o = ids[jj * nb + ii];
        if (o && o !== name && ts.terrains[o].rank < t.rank) { f = lip; break; }
      }
      for (let y = j * B; y < Math.min(W, (j + 1) * B); y++) for (let x = i * B; x < Math.min(W, (i + 1) * B); x++) {
        const ax = ((Math.floor((x + (X0 + wx) * size) * art) % p.c) + p.c) % p.c, ay = ((Math.floor((y + (Y0 + wy) * size) * art) % p.c) + p.c) % p.c;
        const s = (ay * p.c + ax) * 4, q = (y * W + x) * 4;
        if (!tile[s + 3]) continue;
        d[q] = tile[s] * f; d[q + 1] = tile[s + 1] * f; d[q + 2] = tile[s + 2] * f; d[q + 3] = 255;
      }
    }
    c2.putImageData(img, 0, 0);
  }

  UI.Compose = { paint };
})(globalThis.BBB);
