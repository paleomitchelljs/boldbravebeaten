/*
 * The editors (editor.html; node tools/editor.js serves it and saves).
 *   Map         an overworld cell or a dungeon, drawn by the game's own renderer: paint ground, lay and edit decor
 *               (legend squares), rect, fill, pick, erase, undo. Saves the place's map and legend.
 *   Characters  NPCs, townsfolk, foe templates, monsters, heroes, recruits: the sprite, the entry's fields, the body
 *               the game builds from it (attributes, stamina, skills, gear, feats). Saves the entry field by field.
 */
(async function (G) {
  'use strict';
  const UI = G.UI, { h } = UI, S = UI.Sprites, X = G.Explore, Y = G.Yaml, YE = G.YamlEdit, C = G.Character;
  const app = document.getElementById('app');
  app.textContent = 'Loading the game data…';
  await G.Content.load('data/');
  UI.MapView.preload();
  const places = () => G.Content.world.places;
  const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const toast = (m) => UI.toast(m);
  let canSave = false;
  try { canSave = (await fetch('api/ping')).ok; } catch (e) { canSave = false; }

  // ---- Files ------------------------------------------------------------------------------------------------
  const parsedCache = {};
  function parsed(file) {
    const t = G.Content.sources[file];
    if (t == null) return {};
    const c = parsedCache[file];
    if (c && c.t === t) return c.v;
    const v = Y.parse(t) || {};
    parsedCache[file] = { t, v };
    return v;
  }
  async function refetch(file) {
    const t = await (await fetch('data/' + file, { cache: 'no-store' })).text();
    const res = G.Content.installAll(Object.assign({}, G.Content.sources, { [file]: t }));
    if (!res.ok) toast(res.errors.join('; '));
    return t;
  }
  async function api(call, q) {
    if (!canSave) throw new Error('saving needs the editor server: node tools/editor.js');
    const r = await fetch('api/' + call, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(q) });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(j.error || r.statusText);
    return j;
  }

  const ed = { tab: (location.hash.slice(1) || 'map').split('/')[0] };
  function render() {
    app.innerHTML = '';
    const tabs = [['map', 'Map'], ['chars', 'Characters']];
    app.appendChild(h('header', { class: 'top' },
      h('b', null, 'Editors'),
      tabs.map(([id, l]) => h('button', { class: 'tab' + (ed.tab === id ? ' on' : ''), onclick: () => { ed.tab = id; location.hash = id; render(); } }, l)),
      h('span', { class: 'grow' }),
      canSave ? h('span', { class: 'muted' }, 'Saves into data/ (git diff to review)') : h('span', { class: 'warn' }, 'Read only: run node tools/editor.js to save'),
      h('a', { href: 'index.html', target: '_blank' }, 'Game')));
    const body = h('div', { class: 'body' });
    app.appendChild(body);
    if (ed.tab === 'chars') Chars.render(body); else MapEd.render(body);
  }
  window.addEventListener('beforeunload', (e) => { if (MapEd.dirty() || Chars.dirty()) { e.preventDefault(); e.returnValue = ''; } });

  // ---- Map ----------------------------------------------------------------------------------------------------
  const MapEd = (() => {
    const M = { id: null, rows: null, legend: null, undo: [], redo: [], ver: 0, zoom: 2, tool: 'paint', brush: null, size: 1, origin: { x: 0, y: 0 }, view: null, saved: null };
    const ground = () => G.CONFIG.game.ground || {};
    const groundOf = (ch) => (ground()[ch] ? Object.assign({ ch }, ground()[ch]) : null);
    const world = G.World.create(G.World.presetParty(), { log: false });
    const place = () => places()[M.id];
    const W_ = () => M.rows[0].length, H_ = () => M.rows.length;
    const inside = (x, y) => x >= 0 && y >= 0 && x < W_() && y < H_();
    const FILES = ['cities.yaml', 'outdoors.yaml', 'places.yaml'];
    const fileOf = (id) => FILES.find((f) => { const p = parsed(f)[id]; return p && p.map; }) || null;
    const baseGround = () => { const p = place(); return (p.look && p.look.ground) || '.'; };
    // The ground under a square: its letter, a legend square's `on`, else the place's ground.
    function under(ch) {
      if (groundOf(ch) || ch === '.' || ch === '#' || ch === ' ') return ch;
      const d = M.legend[ch];
      return d ? d.on || baseGround() : ch;
    }
    const colour = (ch) => {
      if (ch === ' ') return '#000';
      if (ch === '#') return '#3a3a3e';
      if (ch === '.') return '#6a6250';
      if (ch === '+') return '#8a5a2a';
      const g = groundOf(ch);
      if (g) return g.color || '#777';
      const d = M.legend[ch];
      if (d) return d.kind === 'prop' ? colour(under(ch)) : { monster: '#c0392b', npc: '#e0b040', stairs: '#e8e8e8', chest: '#d0a020' }[d.kind] || '#c080ff';
      return '#f0f';
    };
    const dirty = () => !!M.saved && M.id && (JSON.stringify(M.rows.map((r) => r.join(''))) !== JSON.stringify(M.saved.map) || JSON.stringify(M.legend) !== JSON.stringify(M.saved.legend));

    function load(id) {
      if (dirty() && !confirm('Leave this place without saving?')) return false;
      const p = places()[id];
      if (!p || !p.map) return false;
      M.id = id; M.rows = p.map.map((r) => [...r]); M.legend = clone(p.legend || {});
      M.saved = { map: p.map.slice(), legend: clone(p.legend || {}) };
      M.undo = []; M.redo = []; M.brush = M.brush || ',';
      world.place = id;
      M.origin = { x: Math.max(0, Math.floor(W_() / 2 - 12)), y: Math.max(0, Math.floor(H_() / 2 - 8)) };
      M.file = fileOf(id);
      M.view = null;
      commit();
      return true;
    }
    // The edited rows and legend into the live content, so the renderer draws them.
    function commit() {
      const p = place();
      p.map = M.rows.map((r) => r.join(''));
      p.legend = M.legend;
      M.ver++;
      drawMini();
      showCounts();
    }

    // ---- Edits (one stroke = one undo step) ----
    let stroke = null;
    const begin = () => { stroke = { rows: M.rows.map((r) => r.slice()), legend: clone(M.legend) }; };
    const end = () => { if (!stroke) return; M.undo.push(stroke); if (M.undo.length > 200) M.undo.shift(); M.redo = []; stroke = null; commit(); render(); };
    function undo() { const s = M.undo.pop(); if (!s) return; M.redo.push({ rows: M.rows, legend: M.legend }); M.rows = s.rows; M.legend = s.legend; commit(); }
    function redo() { const s = M.redo.pop(); if (!s) return; M.undo.push({ rows: M.rows, legend: M.legend }); M.rows = s.rows; M.legend = s.legend; commit(); }

    // A decor letter for the same thing on another ground: the one there is, else a new one.
    function letterOn(ch, on) {
      const d = M.legend[ch];
      if (!d || d.on === on || !('on' in d || d.kind === 'prop')) return ch;
      const want = JSON.stringify(Object.assign({}, d, { on }));
      const have = Object.keys(M.legend).find((k) => JSON.stringify(M.legend[k]) === want);
      if (have) return have;
      const k = freeLetter();
      M.legend[k] = Object.assign({}, d, { on });
      return k;
    }
    function freeLetter() {
      const used = new Set(Object.keys(ground()).concat(Object.keys(M.legend), ['#', '.', ' ', '+', '<', '>']));
      for (const r of M.rows) for (const c of r) used.add(c);
      for (const [a, b] of [[0x0180, 0x024f], [0x0400, 0x04ff], [0x0531, 0x0587], [0x16a0, 0x16f0], [0xa000, 0xa48c]]) for (let c = a; c <= b; c++) { const s = String.fromCharCode(c); if (!used.has(s)) return s; }
      throw new Error('no free letter');
    }
    function put(x, y, ch) {
      if (!inside(x, y)) return;
      const cur = M.rows[y][x];
      if (M.legend[ch]) ch = letterOn(ch, M.legend[ch].on != null || M.legend[ch].kind === 'prop' ? under(cur) : M.legend[ch].on);
      else if (M.legend[cur] && groundOf(ch) && M.tool !== 'erase') ch = letterOn(cur, ch);   // ground under decor: the decor stays, on the new ground
      M.rows[y][x] = ch;
    }
    function stamp(x, y, ch) {
      const r = M.size, o = Math.floor((r - 1) / 2);
      for (let dy = 0; dy < r; dy++) for (let dx = 0; dx < r; dx++) put(x - o + dx, y - o + dy, ch);
    }
    function eraseAt(x, y) {
      const r = M.size, o = Math.floor((r - 1) / 2);
      for (let dy = 0; dy < r; dy++) for (let dx = 0; dx < r; dx++) { const a = x - o + dx, b = y - o + dy; if (inside(a, b) && M.legend[M.rows[b][a]]) M.rows[b][a] = under(M.rows[b][a]); }
    }
    function fill(x, y, ch) {
      const from = M.rows[y][x];
      if (from === ch) return;
      const q = [[x, y]], seen = new Set();
      while (q.length && seen.size < 40000) {
        const [a, b] = q.pop(), k = a + ',' + b;
        if (!inside(a, b) || seen.has(k) || M.rows[b][a] !== from) continue;
        seen.add(k); put(a, b, ch);
        q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
      }
    }
    function rect(a, b, ch) {
      const [x0, x1] = [Math.min(a.x, b.x), Math.max(a.x, b.x)], [y0, y1] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) M.tool === 'erase' ? (M.legend[M.rows[y]?.[x]] && (M.rows[y][x] = under(M.rows[y][x]))) : put(x, y, ch);
    }

    // ---- Save ----
    async function save() {
      const id = M.id, file = M.file;
      if (!file) return toast('This place has no map in places, outdoors or cities');
      const map = M.rows.map((r) => r.join(''));
      if (new Set(map.map((r) => [...r].length)).size > 1) return toast('Rows differ in length; not saved');
      try {
        const a = await api('set', { file: 'data/' + file, path: [id, 'map'], value: map });
        const b = await api('set', { file: 'data/' + file, path: [id, 'legend'], value: M.legend, fields: true });
        let kept = '';
        if (file === 'outdoors.yaml') { const k = await api('keep', { place: id }); kept = k.added ? '; added to the layout\'s keep list' : ''; }
        await refetch(file);
        M.saved = { map, legend: clone(M.legend) };
        commit();
        toast(`Saved ${id} to data/${file}: ${a.lines + b.lines} line(s)${kept}${a.generated ? `. Generated by ${a.generated}: its next run overwrites this` : ''}`);
        render();
      } catch (e) { toast('Not saved: ' + e.message); }
    }
    function revert() {
      if (!confirm('Drop the unsaved edits to ' + M.id + '?')) return;
      begin(); M.rows = M.saved.map.map((r) => [...r]); M.legend = clone(M.saved.legend); end(); render();
    }

    // ---- The view ----
    let hover = null, dragFrom = null, panFrom = null, canvasEl = null;
    function scene() {
      const p = place();
      if (!p) return null;
      const actors = [], marks = [];
      const x0 = Math.floor(M.origin.x) - 2, y0 = Math.floor(M.origin.y) - 2, cols = M.view ? M.view.cols + 4 : 40, rows = M.view ? M.view.rows + 4 : 30;
      for (let y = Math.max(0, y0); y < Math.min(H_(), y0 + rows); y++) for (let x = Math.max(0, x0); x < Math.min(W_(), x0 + cols); x++) {
        const d = M.legend[M.rows[y][x]];
        if (!d || d.kind === 'prop' || d.kind === 'pickup') continue;
        if (d.kind === 'npc' && d.npc && G.Content.world.npcs[d.npc]) { const n = G.Content.world.npcs[d.npc]; actors.push(Object.assign({ id: 'n' + x + ',' + y, x, y, label: n.name }, S.lookFor(n.sprite, n.name))); continue; }
        if (d.kind === 'monster') { let L = null; try { L = S.forEncounter(d.foes ? d : (p.encounters || {})[d.encounter] || d); } catch (e) { L = null; } if (L) { actors.push(Object.assign({ id: 'm' + x + ',' + y, x, y, tag: 'enemy' }, L)); continue; } }
        if (d.sprite && d.sprite !== 'none' && d.kind !== 'stairs') continue;   // drawn as its prop
        marks.push({ x, y, type: 'ghost', text: d.kind === 'stairs' ? (d.edge ? '↦' : '⇅') : d.kind[0].toUpperCase() });
      }
      if (hover) {
        if (dragFrom && (M.tool === 'rect')) marks.push(...rectMarks(dragFrom, hover));
        else { const r = M.tool === 'paint' || M.tool === 'erase' ? M.size : 1, o = Math.floor((r - 1) / 2); for (let dy = 0; dy < r; dy++) for (let dx = 0; dx < r; dx++) marks.push({ x: hover.x - o + dx, y: hover.y - o + dy, type: 'select' }); }
      }
      return {
        w: W_(), h: H_(), tileset: p.look && p.look.tileset, tileKey: 'ed' + M.ver,
        cell: (x, y) => X.peek(world, x, y),
        outside: p.world ? (x, y) => X.across(M.id, x, y) : null,
        seen: () => true, origin: M.origin, actors, marks,
        describe: (x, y) => describe(x, y),
      };
    }
    const rectMarks = (a, b) => { const out = []; for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) out.push({ x, y, type: 'select' }); return out; };
    function describe(x, y) {
      if (!inside(x, y)) return '';
      const ch = M.rows[y][x], d = M.legend[ch], g = groundOf(under(ch));
      return `${x},${y}  ${JSON.stringify(ch)}  ${d ? (d.label || d.kind) + (d.sprite ? ' [' + d.sprite + ']' : '') + ' on ' : ''}${g ? g.name : ch === '#' ? 'wall' : ch === '.' ? 'floor' : ch}`;
    }
    function cellAt(ev) {
      const v = M.view, r = v.el.getBoundingClientRect();
      const px = (ev.clientX - r.left) / r.width * v.el.width, py = (ev.clientY - r.top) / r.height * v.el.height;
      const org = v.org || M.origin, size = 16 * v.S;
      return { x: Math.floor(px / size + org.x), y: Math.floor(py / size + org.y) };
    }
    function makeView(holder) {
      if (M.view) M.view.destroy();
      const S_ = M.zoom, cols = Math.ceil(1024 / (16 * S_)), rows = Math.ceil(640 / (16 * S_));
      const v = UI.MapView.create({ cols, rows, scale: S_, scene, label: 'Map being edited' });
      v.cols = cols; v.rows = rows; v.S = S_;
      M.view = v;
      canvasEl = v.el;
      v.el.addEventListener('contextmenu', (e) => e.preventDefault());
      v.el.addEventListener('pointerdown', (ev) => {
        v.el.setPointerCapture(ev.pointerId);
        const c = cellAt(ev);
        if (ev.button === 1 || ev.button === 2 || ev.shiftKey && ev.button === 0 && M.tool !== 'rect') { panFrom = { x: ev.clientX, y: ev.clientY, o: Object.assign({}, M.origin) }; return; }
        if (ev.altKey || M.tool === 'pick') return pick(c);
        if (!inside(c.x, c.y)) return;
        begin();
        if (M.tool === 'fill') { fill(c.x, c.y, M.brush); end(); return; }
        dragFrom = c;
        if (M.tool === 'paint') { stamp(c.x, c.y, M.brush); commit(); }
        if (M.tool === 'erase') { eraseAt(c.x, c.y); commit(); }
      });
      v.el.addEventListener('pointermove', (ev) => {
        if (panFrom) { const size = 16 * v.S * (v.el.getBoundingClientRect().width / v.el.width); M.origin = clampOrigin(panFrom.o.x - (ev.clientX - panFrom.x) / size, panFrom.o.y - (ev.clientY - panFrom.y) / size); drawMini(); return; }
        const c = cellAt(ev);
        hover = c;
        status(describe(c.x, c.y));
        if (dragFrom && M.tool === 'paint') { stamp(c.x, c.y, M.brush); commit(); }
        if (dragFrom && M.tool === 'erase') { eraseAt(c.x, c.y); commit(); }
      });
      const up = (ev) => {
        if (panFrom) { panFrom = null; return; }
        if (!dragFrom) return;
        if (M.tool === 'rect') rect(dragFrom, cellAt(ev), M.brush);
        dragFrom = null; end();
      };
      v.el.addEventListener('pointerup', up);
      v.el.addEventListener('pointerleave', () => { hover = null; });
      v.el.addEventListener('wheel', (ev) => { ev.preventDefault(); M.origin = clampOrigin(M.origin.x + ev.deltaX / 40, M.origin.y + ev.deltaY / 40); drawMini(); }, { passive: false });
      holder.appendChild(v.el);
      v.start();
    }
    const clampOrigin = (x, y) => ({ x: Math.max(-4, Math.min(W_() - (M.view ? M.view.cols : 10) + 4, x)), y: Math.max(-4, Math.min(H_() - (M.view ? M.view.rows : 10) + 4, y)) });
    function pick(c) {
      if (!inside(c.x, c.y)) return;
      const ch = M.rows[c.y][c.x];
      M.brush = ch; if (M.tool === 'pick') M.tool = 'paint';
      render();
    }

    // ---- The minimap ----
    let mini = null;
    function drawMini() {
      if (!mini || !M.rows) return;
      const k = Math.max(1, Math.floor(200 / Math.max(W_(), H_())));
      mini.width = W_() * k; mini.height = H_() * k;
      const c = mini.getContext('2d');
      for (let y = 0; y < H_(); y++) for (let x = 0; x < W_(); x++) { c.fillStyle = colour(M.rows[y][x]); c.fillRect(x * k, y * k, k, k); }
      if (M.view) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(M.origin.x * k + 0.5, M.origin.y * k + 0.5, M.view.cols * k, M.view.rows * k); }
    }
    let statusEl = null, countEl = null;
    const status = (t) => { if (statusEl) statusEl.textContent = t; };
    function showCounts() { if (countEl) countEl.textContent = `${W_()}×${H_()} · ${Object.keys(M.legend).length} legend letters · ${M.undo.length} undo${dirty() ? ' · unsaved' : ''}`; }

    // ---- Panels ----
    function placeList() {
      const ps = places(), out = { world: [], other: [] };
      for (const [id, p] of Object.entries(ps)) if (p.map) (p.world ? out.world : out.other).push([id, p]);
      out.world.sort((a, b) => a[1].world[0] - b[1].world[0] || a[1].world[1] - b[1].world[1]);
      out.other.sort((a, b) => a[0].localeCompare(b[0]));
      return out;
    }
    function worldGrid() {
      const L = placeList().world, rs = L.map(([, p]) => p.world[0]), cs = L.map(([, p]) => p.world[1]);
      const r0 = Math.min(...rs), c0 = Math.min(...cs), r1 = Math.max(...rs), c1 = Math.max(...cs);
      const by = {}; for (const [id, p] of L) by[p.world[0] + ',' + p.world[1]] = [id, p];
      const g = h('div', { class: 'wgrid', style: { gridTemplateColumns: `repeat(${c1 - c0 + 1}, 1fr)` } });
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const e = by[r + ',' + c];
        g.appendChild(e ? h('button', { class: 'wcell' + (e[0] === M.id ? ' on' : ''), title: `${e[0]}: ${e[1].name}`, onclick: () => { if (load(e[0])) render(); } }, '') : h('span'));
      }
      return g;
    }
    function palette() {
      const ts = place().look && place().look.tileset ? UI.Tilemap.tileset(place().look.tileset) : null;
      const terr = ts ? ts.raw.terrains || {} : {};
      const used = new Set(); for (const r of M.rows) for (const c of r) used.add(c);
      const gs = Object.entries(ground()).filter(([, g]) => !ts || !g.tile || terr[g.tile]);
      gs.sort((a, b) => (used.has(b[0]) - used.has(a[0])) || a[1].name.localeCompare(b[1].name));
      const sw = (ch, name, col, extra) => h('button', { class: 'sw' + (M.brush === ch ? ' on' : ''), title: `${name} ${JSON.stringify(ch)}`, onclick: () => { M.brush = ch; if (M.tool === 'erase' || M.tool === 'pick') M.tool = 'paint'; render(); } },
        h('i', { style: { background: col } }), h('span', null, name), extra ? h('small', null, extra) : null);
      const base = [['#', 'Wall', '#3a3a3e'], ['.', 'Floor', '#6a6250'], [' ', 'Rock (nothing)', '#000'], ['+', 'Door', '#8a5a2a']];
      return h('div', { class: 'pal' },
        h('h4', null, 'Ground'),
        gs.map(([ch, g]) => sw(ch, g.name, g.color || '#777', used.has(ch) ? '' : 'unused here')),
        h('h4', null, 'Structure'),
        base.map(([ch, n, c]) => sw(ch, n, c)));
    }
    function decorPanel() {
      const p = place(), q = (M.dq || '').toLowerCase();
      const count = {}; for (const r of M.rows) for (const c of r) count[c] = (count[c] || 0) + 1;
      const rows = Object.entries(M.legend).filter(([k, d]) => !q || JSON.stringify(d).toLowerCase().includes(q) || k === q);
      rows.sort((a, b) => (a[1].kind || '').localeCompare(b[1].kind || '') || String(a[1].sprite || a[1].label).localeCompare(String(b[1].sprite || b[1].label)));
      const sel = M.legend[M.brush];
      return h('div', { class: 'decor' },
        h('h4', null, 'Decor and places (legend)'),
        h('input', { type: 'search', placeholder: 'Filter: sprite, label, kind…', value: M.dq || '', oninput: (e) => { M.dq = e.target.value; const box = document.getElementById('decor-list'); if (box) { box.replaceWith(decorList()); } } }),
        decorList(),
        sel ? inspector(M.brush, sel, count[M.brush] || 0) : null,
        newDecor());
      function decorList() {
        return h('div', { id: 'decor-list', class: 'dlist' }, rows.filter(([k, d]) => !(M.dq) || JSON.stringify(d).toLowerCase().includes((M.dq || '').toLowerCase())).map(([k, d]) =>
          h('button', { class: 'drow' + (M.brush === k ? ' on' : ''), onclick: () => { M.brush = k; if (M.tool !== 'rect' && M.tool !== 'fill') M.tool = 'paint'; render(); } },
            h('code', null, k), h('span', { class: 'k' }, d.kind), h('span', null, d.label || d.sprite || d.to || d.npc || ''), h('small', null, `${d.sprite ? d.sprite : ''}${d.on ? ' on ' + JSON.stringify(d.on) : ''} ×${count[k] || 0}`))));
      }
      void p;
    }
    // The selected legend letter's fields (every square with this letter changes).
    function inspector(k, d, n) {
      const ta = h('textarea', { rows: 6, spellcheck: false }, Y.stringify(d).replace(/\n$/, ''));
      return h('div', { class: 'insp' },
        h('h4', null, `Letter ${JSON.stringify(k)}: ${n} square(s)`),
        ta,
        h('div', { class: 'row' },
          h('button', { onclick: () => { try { const v = Y.parse(ta.value); if (!v || typeof v !== 'object') throw new Error('not a map'); begin(); M.legend[k] = v; end(); render(); } catch (e) { toast('Not applied: ' + e.message); } } }, 'Apply'),
          h('button', { onclick: () => { if (n && !confirm(`Remove ${n} square(s) of it, back to their ground?`)) return; begin(); for (const r of M.rows) for (let x = 0; x < r.length; x++) if (r[x] === k) r[x] = d.on || baseGround(); delete M.legend[k]; M.brush = d.on || ','; end(); render(); } }, 'Delete letter')));
    }
    function newDecor() {
      const ts = place().look && place().look.tileset ? UI.Tilemap.tileset(place().look.tileset) : null;
      const props = Array.from(new Set(Object.keys((ts && ts.raw.props) || {}).concat(Object.keys(UI.MapView.PROPS || {})))).sort();
      const f = { sprite: h('input', { list: 'ed-props', placeholder: 'sprite (prop name)' }), label: h('input', { placeholder: 'label (shown on hover)' }), kind: UI.select(null, 'prop', [['prop', 'prop'], ['note', 'note (says text)'], ['chest', 'chest'], ['pickup', 'pickup']], () => {}), solid: h('input', { type: 'checkbox', checked: true }) };
      return h('details', { class: 'newd' }, h('summary', null, 'New decor'),
        h('datalist', { id: 'ed-props' }, props.map((p) => h('option', { value: p }))),
        f.sprite, f.label, h('label', null, f.kind), h('label', null, f.solid, ' solid (blocks walking)'),
        h('button', { onclick: () => {
          const sp = f.sprite.value.trim();
          if (!sp) return toast('Give it a sprite');
          const d = { kind: f.kind.value, sprite: sp }; if (f.label.value.trim()) d.label = f.label.value.trim(); if (!f.solid.checked) d.solid = false; d.on = place().world ? ',' : baseGround();
          if (place().world) d.scatter = true;
          begin(); const k = freeLetter(); M.legend[k] = d; end(); M.brush = k; M.tool = 'paint'; render();
        } }, 'Add, then paint it'));
    }

    function render_(body) {
      if (!M.id) { const first = placeList().world[0] || placeList().other[0]; const want = (location.hash.split('/')[1] || '').trim(); load(places()[want] && places()[want].map ? want : first[0]); }
      const L = placeList();
      const toolBtn = (t, label, key) => h('button', { class: 'tool' + (M.tool === t ? ' on' : ''), title: `${label} (${key})`, onclick: () => { M.tool = t; render(); } }, label);
      const p = place();
      const side = h('aside', { class: 'side' },
        h('h4', null, 'Place'),
        UI.select('ed-place', M.id, [].concat(L.world.map(([id, q]) => [id, `${id}: ${q.name}`]), [['', '──────────']], L.other.map(([id, q]) => [id, `${id}: ${q.name || ''}`])), (v) => { if (v && load(v)) { location.hash = 'map/' + v; render(); } }),
        h('div', { class: 'muted small' }, 'The overworld:'),
        worldGrid(),
        h('div', { class: 'muted small' }, M.file ? `data/${M.file}` + (M.file === 'cities.yaml' ? ' (generated by tools/citygen.js: overwritten on its next run)' : M.file === 'outdoors.yaml' ? ' (saving adds it to the layout\'s keep list)' : '') : 'no source file'),
        h('h4', null, 'Tools'),
        h('div', { class: 'row wrap' }, toolBtn('paint', 'Paint', 'B'), toolBtn('rect', 'Rect', 'R'), toolBtn('fill', 'Fill', 'F'), toolBtn('pick', 'Pick', 'I'), toolBtn('erase', 'Erase decor', 'E')),
        h('div', { class: 'row' }, 'Brush', [1, 2, 3, 5, 9].map((n) => h('button', { class: 'tool' + (M.size === n ? ' on' : ''), onclick: () => { M.size = n; render(); } }, String(n)))),
        h('div', { class: 'row' }, 'Zoom', [1, 2, 3, 4].map((n) => h('button', { class: 'tool' + (M.zoom === n ? ' on' : ''), onclick: () => { M.zoom = n; M.view = null; render(); } }, n + '×'))),
        h('div', { class: 'row' },
          h('button', { onclick: () => { undo(); render(); }, disabled: !M.undo.length }, 'Undo'),
          h('button', { onclick: () => { redo(); render(); }, disabled: !M.redo.length }, 'Redo'),
          h('button', { onclick: revert, disabled: !dirty() }, 'Revert'),
          h('button', { class: 'save', onclick: save, disabled: !canSave || !dirty() }, 'Save')),
        h('div', { class: 'muted small' }, 'Brush: ', h('code', null, JSON.stringify(M.brush)), ' ', M.legend[M.brush] ? (M.legend[M.brush].label || M.legend[M.brush].sprite) : (groundOf(M.brush) || {}).name || ''),
        h('p', { class: 'muted small' }, 'Drag to paint. Alt-click picks. Right-drag, shift-drag or the wheel pans; arrows too. ⌘Z / ⇧⌘Z. Ground painted on decor keeps the decor, on the new ground.'),
        palette());
      const holder = h('div', { class: 'canvas' });
      mini = h('canvas', { class: 'mini', title: 'Click to look there' });
      mini.addEventListener('pointerdown', (ev) => { const r = mini.getBoundingClientRect(), k = mini.width / W_(); const x = (ev.clientX - r.left) / r.width * mini.width / k, y = (ev.clientY - r.top) / r.height * mini.height / k; M.origin = clampOrigin(x - M.view.cols / 2, y - M.view.rows / 2); drawMini(); });
      statusEl = h('div', { class: 'status' }, ' ');
      countEl = h('div', { class: 'muted small' });
      const mainCol = h('section', { class: 'main' }, h('div', { class: 'row' }, h('b', null, p.name || M.id), h('span', { class: 'muted' }, p.blurb || '')), holder, statusEl);
      const right = h('aside', { class: 'side right' }, h('h4', null, 'Whole map'), mini, countEl, decorPanel());
      body.appendChild(h('div', { class: 'mapgrid' }, side, mainCol, right));
      if (!M.view) makeView(holder); else holder.appendChild(M.view.el);
      drawMini(); showCounts();
    }
    document.addEventListener('keydown', (e) => {
      if (ed.tab !== 'map' || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName)) return;
      const k = e.key.toLowerCase(), step = e.shiftKey ? 12 : 4;
      if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); render(); return; }
      if ((e.metaKey || e.ctrlKey) && k === 's') { e.preventDefault(); save(); return; }
      const pan = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] }[k];
      if (pan) { e.preventDefault(); M.origin = clampOrigin(M.origin.x + pan[0], M.origin.y + pan[1]); drawMini(); return; }
      const t = { b: 'paint', r: 'rect', f: 'fill', i: 'pick', e: 'erase' }[k];
      if (t) { M.tool = t; render(); }
      if (k === '[' || k === ']') { const s = [1, 2, 3, 5, 9], i = s.indexOf(M.size); M.size = s[Math.max(0, Math.min(s.length - 1, i + (k === ']' ? 1 : -1)))]; render(); }
    });
    return { render: render_, dirty, open: (id, x, y) => { if (load(id)) { if (x != null) M.origin = clampOrigin(x - 12, y - 8); ed.tab = 'map'; location.hash = 'map/' + id; render(); } } };
  })();

  // ---- Characters ---------------------------------------------------------------------------------------------
  const Chars = (() => {
    const GROUPS = [
      { id: 'people', label: 'People (NPCs)', file: 'npcs.yaml', all: (d) => d, path: (id) => [id], side: 'npc' },
      { id: 'towns', label: 'Townsfolk (generated)', file: 'citizens.yaml', all: (d) => d, path: (id) => [id], side: 'npc' },
      { id: 'foes', label: 'Foe templates', file: 'foes.yaml', all: (d) => d, path: (id) => [id], side: 'enemy' },
      { id: 'monsters', label: 'Monsters', file: 'monsters.yaml', all: (d) => d, path: (id) => [id], side: 'enemy' },
      { id: 'heroes', label: 'Heroes (presets)', file: 'start.yaml', all: (d) => Object.fromEntries((d.presets || []).map((x) => [x.id, x])), path: (id) => ['presets', { id }], side: 'party' },
      { id: 'recruits', label: 'Recruits', file: 'start.yaml', all: (d) => Object.fromEntries((d.recruits || []).map((x) => [x.id, x])), path: (id) => ['recruits', { id }], side: 'party' },
    ];
    const K = { group: 'people', id: null, entry: null, saved: null, q: '', level: 3, seed: 1 };
    const grp = () => GROUPS.find((g) => g.id === K.group);
    const list = () => grp().all(parsed(grp().file)) || {};
    const dirty = () => !!K.entry && JSON.stringify(K.entry) !== JSON.stringify(K.saved);
    function pickEntry(id) {
      if (dirty() && !confirm('Leave this one without saving?')) return;
      K.id = id; K.entry = clone(list()[id]); K.saved = clone(K.entry);
      if (K.entry && K.entry.level) K.level = K.entry.level;
    }
    // The body the game builds from the entry.
    function build() {
      const e = K.entry, g = grp();
      if (!e) return null;
      try {
        if (g.id === 'foes') { const keep = G.Enemies.TEMPLATES[K.id]; G.Enemies.TEMPLATES[K.id] = e; try { return G.Enemies.generate(K.id, K.level, { seed: K.seed }); } finally { G.Enemies.TEMPLATES[K.id] = keep; } }
        if (g.id === 'monsters') { const keep = G.Enemies.MONSTERS[K.id]; G.Enemies.MONSTERS[K.id] = e; try { return G.Enemies.makeMonster(K.id, { level: e.level })[0]; } finally { G.Enemies.MONSTERS[K.id] = keep; } }
        if (g.side === 'party') return G.World.makeCharacter(Object.assign({}, e, { level: K.level }));
        if (e.attrs) { const c = C.newCharacter({ name: e.name, base: Object.assign({}, e.attrs), starterGear: false }); return c; }
      } catch (err) { return { error: err.message }; }
      return null;
    }
    const lookOf = (e) => (grp().side === 'party' ? { side: 'party', name: e.name, look: e.look || {} } : { side: 'enemy', sprite: e.sprite, name: e.name });

    function card(c) {
      if (!c) return h('p', { class: 'muted' }, 'No body: this entry has no attributes.');
      if (c.error) return h('p', { class: 'warn' }, 'The game could not build it: ' + c.error);
      const wname = (w) => w ? [w.quality && w.quality !== 'average' ? w.quality : '', w.material || '', (G.DATA.WEAPONS[w.type] || {}).name || w.type || w.name || ''].filter(Boolean).join(' ') : '';
      const attrs = G.CONFIG.attributes.map((a) => h('div', { class: 'stat' }, h('small', null, a), h('b', null, String(C.attr(c, a)))));
      const skills = Object.entries(c.skills || {}).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
      let arm = ''; try { const ai = C.armorInfo(c); arm = c.armor ? [c.armor.type, c.armor.material !== c.armor.type ? c.armor.material : ''].filter(Boolean).join(' ') + (c.armor.coverage ? ` (${c.armor.coverage})` : '') + (ai ? '' : '') : 'none'; } catch (e) { arm = c.armor ? JSON.stringify(c.armor).slice(0, 60) : 'none'; }
      return h('div', { class: 'card' },
        h('div', { class: 'stats' }, attrs, h('div', { class: 'stat' }, h('small', null, 'Stamina'), h('b', null, String(C.maxStamina(c)))), c.level ? h('div', { class: 'stat' }, h('small', null, 'Level'), h('b', null, String(c.level))) : null),
        h('p', null, h('b', null, 'Skills: '), skills.length ? skills.map(([k, n]) => `${k} ${n}`).join(', ') : 'none'),
        h('p', null, h('b', null, 'Weapons: '), (c.weapons || []).map(wname).join(', ') || (c.natural ? 'natural' : 'none')),
        h('p', null, h('b', null, 'Armor: '), arm, c.shield ? `; shield ${c.shield.type || c.shield.size || ''} ${c.shield.material || ''}` : ''),
        h('p', null, h('b', null, 'Feats: '), (Array.isArray(c.feats) ? c.feats : Object.keys(c.feats || {})).join(', ') || 'none'));
    }
    // Every map square that shows this one (an NPC's legend square; a recruit's place).
    function uses() {
      const out = [];
      for (const [pid, p] of Object.entries(places())) {
        if (!p.map || !p.legend) continue;
        const ks = Object.keys(p.legend).filter((k) => { const d = p.legend[k]; return (K.group === 'people' || K.group === 'towns') ? d.npc === K.id : (d.foes || []).some((f) => f.monster === K.id || f.foe === K.id || f.template === K.id); });
        if (!ks.length) continue;
        for (let y = 0; y < p.map.length; y++) { const r = [...p.map[y]]; for (let x = 0; x < r.length; x++) if (ks.includes(r[x])) out.push([pid, x, y]); }
      }
      if (K.entry && K.entry.place && K.entry.at) out.push([K.entry.place, K.entry.at[0], K.entry.at[1]]);
      return out.slice(0, 40);
    }
    async function save() {
      const g = grp();
      try {
        const r = await api('set', { file: 'data/' + g.file, path: g.path(K.id), value: K.entry, fields: true });
        await refetch(g.file);
        K.saved = clone(K.entry);
        toast(`Saved ${K.id} to data/${g.file}: ${r.lines} line(s)${r.generated ? `. Generated by ${r.generated}: its next run overwrites this` : ''}`);
        render();
      } catch (e) { toast('Not saved: ' + e.message); }
    }

    let fromHash = true;
    function render_(body) {
      if (fromHash) { fromHash = false; const [, g, id] = location.hash.slice(1).split('/'); if (GROUPS.some((x) => x.id === g)) { K.group = g; if (id && list()[id]) pickEntry(id); } }
      const all = list();
      if (!K.id || !all[K.id]) pickEntry(Object.keys(all)[0]);
      const q = K.q.toLowerCase();
      const ids = Object.keys(all).filter((id) => !q || id.toLowerCase().includes(q) || String(all[id].name || '').toLowerCase().includes(q) || String(all[id].title || '').toLowerCase().includes(q));
      const listEl = h('div', { class: 'clist' }, ids.map((id) => h('button', { class: 'crow' + (id === K.id ? ' on' : ''), onclick: () => { pickEntry(id); render(); } }, h('b', null, all[id].name || id), h('small', null, [all[id].title, all[id].faction].filter(Boolean).join(' · ') || id))));
      const side = h('aside', { class: 'side' },
        UI.select('ed-group', K.group, GROUPS.map((g) => [g.id, g.label]), (v) => { if (dirty() && !confirm('Leave without saving?')) return render(); K.group = v; K.id = null; render(); }),
        h('input', { type: 'search', placeholder: 'Search name, id, title…', value: K.q, oninput: (e) => { K.q = e.target.value; const s = e.target.selectionStart; render(); const i = document.querySelector('.side input[type=search]'); if (i) { i.focus(); i.setSelectionRange(s, s); } } }),
        h('div', { class: 'muted small' }, `${ids.length} of ${Object.keys(all).length} · data/${grp().file}`),
        listEl);
      const e = K.entry;
      if (!e) { body.appendChild(h('div', { class: 'chargrid' }, side, h('section', { class: 'main' }, 'Nothing here.'))); return; }
      const c = build();
      const set = (k, v) => { if (v === '' || v == null) delete K.entry[k]; else K.entry[k] = v; render(); };
      const text = (k, label, wide) => h('label', { class: wide ? 'wide' : '' }, h('small', null, label || k), h('input', { value: e[k] == null ? '' : String(e[k]), onchange: (ev) => set(k, ev.target.value) }));
      const numF = (k, label) => h('label', null, h('small', null, label || k), h('input', { type: 'number', value: e[k] == null ? '' : e[k], onchange: (ev) => set(k, ev.target.value === '' ? null : Number(ev.target.value)) }));
      // The sprite: {art, kind, tint, scale} (a foe, an NPC), or a hero's look.sprite "art:<key>".
      const party = grp().side === 'party';
      const sp = party ? null : (typeof e.sprite === 'object' && e.sprite) ? e.sprite : (e.sprite ? { kind: e.sprite } : {});
      const setSp = (k, v) => { const o = Object.assign({}, sp); if (v === '' || v == null) delete o[k]; else o[k] = v; K.entry.sprite = Object.keys(o).length === 1 && o.kind ? o.kind : o; render(); };
      const artKeys = Object.keys(G.Content.world.art || {}).sort();
      const spriteF = party
        ? h('label', { class: 'wide' }, h('small', null, 'art (look.sprite)'), h('input', { list: 'ed-art', value: String((e.look || {}).sprite || '').replace(/^art:/, ''), onchange: (ev) => { K.entry.look = Object.assign({}, e.look || {}, { sprite: ev.target.value ? 'art:' + ev.target.value : undefined }); if (!K.entry.look.sprite) delete K.entry.look.sprite; render(); } }))
        : [h('label', null, h('small', null, 'art'), h('input', { list: 'ed-art', value: sp.art || '', onchange: (ev) => setSp('art', ev.target.value) })),
          h('label', null, h('small', null, 'kind (fallback figure)'), UI.select(null, sp.kind || '', [['', '—']].concat(S.KINDS.map((k) => [k, k])), (v) => setSp('kind', v))),
          h('label', null, h('small', null, 'tint'), h('input', { value: sp.tint || '', placeholder: '#rrggbb', onchange: (ev) => setSp('tint', ev.target.value) })),
          h('label', null, h('small', null, 'scale'), h('input', { type: 'number', step: 0.05, value: sp.scale || '', onchange: (ev) => setSp('scale', ev.target.value === '' ? null : Number(ev.target.value)) }))];
      const attrs = e.attrs ? h('div', { class: 'attrs' }, G.CONFIG.attributes.filter((a) => a in e.attrs || !party).map((a) => h('label', null, h('small', null, a), h('input', { type: 'number', value: e.attrs[a] == null ? '' : e.attrs[a], onchange: (ev) => { K.entry.attrs = Object.assign({}, e.attrs); if (ev.target.value === '') delete K.entry.attrs[a]; else K.entry.attrs[a] = Number(ev.target.value); render(); } })))) : null;
      const ta = h('textarea', { class: 'yaml', rows: 18, spellcheck: false }, Y.stringify(e).replace(/\n$/, ''));
      const fig = h('div', { class: 'fig' }, S.figure(lookOf(e), 5), S.portrait(lookOf(e), 96));
      const factions = Object.keys(G.Content.world.factions || {}).sort();
      const main = h('section', { class: 'main' },
        h('div', { class: 'row' }, fig, h('div', null,
          h('h2', null, e.name || K.id, ' ', h('small', { class: 'muted' }, K.id)),
          e.title || e.blurb ? h('p', { class: 'muted' }, e.title || e.blurb) : null,
          (grp().id === 'foes' || party) ? h('div', { class: 'row' }, 'Built at level', h('input', { type: 'number', min: 1, max: 12, value: K.level, style: { width: '4em' }, onchange: (ev) => { K.level = Number(ev.target.value) || 1; render(); } }), grp().id === 'foes' ? h('button', { onclick: () => { K.seed++; render(); } }, 'Re-roll') : null) : null,
          h('div', { class: 'row' }, h('button', { onclick: () => { K.entry = clone(K.saved); render(); }, disabled: !dirty() }, 'Revert'), h('button', { class: 'save', onclick: save, disabled: !canSave || !dirty() }, 'Save')),
          grp().id === 'towns' ? h('p', { class: 'warn small' }, 'Generated by tools/citygen.js from assets/world/cities.yaml: its next run overwrites edits here.') : null)),
        h('datalist', { id: 'ed-art' }, artKeys.map((k) => h('option', { value: k }))),
        h('datalist', { id: 'ed-fac' }, factions.map((k) => h('option', { value: k }))),
        h('h3', null, 'As the game builds it'), card(c),
        h('h3', null, 'Fields'),
        h('div', { class: 'form' }, text('name'), 'title' in e || grp().side === 'npc' ? text('title') : null,
          h('label', null, h('small', null, 'faction'), h('input', { list: 'ed-fac', value: e.faction || '', onchange: (ev) => set('faction', ev.target.value) })),
          spriteF, grp().side === 'npc' ? [numF('disposition'), numF('willingness'), numF('courage'), numF('patience'), text('glyph'), text('look', 'look (description)', true), text('greeting', null, true)] : null,
          grp().id === 'monsters' ? [numF('level'), numF('xp'), text('blurb', null, true)] : null,
          party ? [text('blurb', null, true), text('pitch', null, true), text('kit')] : null),
        attrs ? h('h4', null, 'Attributes') : null, attrs,
        h('h3', null, 'The whole entry (YAML)'),
        h('p', { class: 'muted small' }, 'Gear, skills, feats, topics and the rest: edit here and Apply. Save writes only the fields that changed.'),
        ta,
        h('div', { class: 'row' }, h('button', { onclick: () => { try { const v = Y.parse(ta.value); if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('not a map'); K.entry = v; render(); } catch (err) { toast('Not applied: ' + err.message); } } }, 'Apply text')),
        (() => { const u = uses(); return u.length ? [h('h3', null, 'On the map'), h('div', { class: 'row wrap' }, u.map(([pid, x, y]) => h('button', { onclick: () => MapEd.open(pid, x, y) }, `${pid} ${x},${y}`)))] : null; })());
      body.appendChild(h('div', { class: 'chargrid' }, side, main));
    }
    return { render: render_, dirty };
  })();

  render();
})(globalThis.BBB);
