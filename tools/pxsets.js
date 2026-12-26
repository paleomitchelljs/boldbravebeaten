#!/usr/bin/env node
// Launches and fetches PixelLab sets and objects from a manifest (docs/world/ART-REVISION.md), within a budget.
//   node tools/pxsets.js import DIR            our own fills as chain bases (free): DIR/bases.json, from the live tileset
//   node tools/pxsets.js launch DIR [name...]  what the manifest lists and has no id yet (all, or those named)
//   node tools/pxsets.js fetch DIR             finished work into DIR/sheets, DIR/objects, DIR/kits
//   node tools/pxsets.js status DIR
// DIR/sets.json: {stop: balance never gone under, sets: {name: {tool?, args, lower?, upper?, style?, est}}}. `lower`,
// `upper`: a name in bases.json (or `set:NAME:upper`, a fetched set's own fill). `style`: a png in DIR/style.
// `into`: draws the white part of DIR/into/NAME-mask.png anew in DIR/into/NAME.png (create_map_object, up to 192x192). DIR/ids.json: name -> {id, tool, cost}.
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { call, callAsync } = require('./pixellab.js');
const repo = path.resolve(__dirname, '..');
const [cmd, dirArg, ...names] = process.argv.slice(2);
if (!cmd || !dirArg) { console.error('usage: node tools/pxsets.js import|launch|fetch|status DIR [name...]'); process.exit(2); }
const dir = path.resolve(dirArg), J = (f, d) => (fs.existsSync(path.join(dir, f)) ? JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) : d);
const save = (f, o) => fs.writeFileSync(path.join(dir, f), JSON.stringify(o, null, 1) + '\n');
const balance = () => +/generations_remaining: (\d+)/.exec(call('get_balance').text)[1];
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
const M = J('sets.json', { stop: 1e9, sets: {} }), ids = J('ids.json', {}), bases = J('bases.json', {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const curl = (url, out) => { try { execFileSync('curl', ['-sfL', '--max-time', '60', '-o', out, url]); return true; } catch (e) { fs.rmSync(out, { force: true }); return false; } };
const baseOf = (spec) => {
  const m = /^set:(.+):(upper|lower)$/.exec(spec);
  if (!m) { if (!bases[spec]) throw new Error('no base ' + spec); return bases[spec]; }
  const f = path.join(dir, 'sheets', m[1] + '.meta.json'); if (!fs.existsSync(f)) return null;
  const meta = JSON.parse(fs.readFileSync(f, 'utf8')), id = (meta.base_tile_ids || (meta.tileset_data || {}).base_tile_ids || {})[m[2]];
  if (!id) throw new Error(`${m[1]}: no ${m[2]} base id in its metadata`); return id;
};
(async () => {
  if (cmd === 'import') {
    for (const [name, b] of Object.entries(J('import.json', {}))) {
      if (bases[name]) continue;
      const img = fs.readFileSync(path.join(dir, 'import', b.sheet)).toString('base64');
      const r = call('import_tiles', { kind: 'topdown_tileset', images: ['data:image/png;base64,' + img], tile_size: 64, lower_description: b.lower, upper_description: b.upper, name: 'w1 ' + name });
      const id = (UUID.exec(r.text) || [])[0]; if (r.error || !id) { console.log(name, 'REFUSED', r.text.slice(0, 400)); continue; }
      const g = call('get_topdown_tileset', { tileset_id: id }).text; bases['_' + name] = id;
      if (process.env.DEBUG) console.log(g);
      const up = /upper[^\n]*?([0-9a-f]{8}-[0-9a-f-]{27})/i.exec(g); if (up) bases[name] = up[1];
      save('bases.json', bases); const lo = /lower[^\n]*?([0-9a-f]{8}-[0-9a-f-]{27})/i.exec(g); if (lo) bases[name + ':lower'] = lo[1]; save('bases.json', bases); console.log(name, id, 'upper base', bases[name]);
    }
  } else if (cmd === 'launch') {
    let bal = balance(); const jobs = []; const todo = Object.entries(M.sets).filter(([n]) => !ids[n] && (!names.length || names.includes(n)));
    for (const [n, s] of todo) {
      const est = s.est || 25; if (bal - est < M.stop) { console.log(`${n}: ${est} would pass the stop (${bal} left, stop ${M.stop})`); break; }
      const args = Object.assign({}, s.args); let wait = false;
      for (const k of ['lower', 'upper']) if (s[k]) { const id = baseOf(s[k]); if (!id) wait = true; args[k + '_base_tile_id'] = id; }
      if (wait) { console.log(n, 'waits for the set it chains on'); continue; }
      if (s.into) { const b = (f) => fs.readFileSync(path.join(dir, 'into', f)).toString('base64'); args.background_image = JSON.stringify({ type: 'base64', base64: b(s.into + '.png') }); args.inpainting = JSON.stringify({ type: 'mask', mask_image: b(s.into + '-mask.png') }); }
      if (s.style) args.style_image_base64 = fs.readFileSync(path.join(dir, 'style', s.style)).toString('base64');
      if (s.tile_style) args.style_images = [{ base64: fs.readFileSync(path.join(dir, 'import', s.tile_style)).toString('base64'), width: 64, height: 64 }];
      bal -= est;
      jobs.push((async () => {
        const go = () => callAsync(s.tool || 'create_topdown_tileset', args); let r = await go();
        for (let i = 0; r.error && /concurrent|too many|slots|rate limit/i.test(r.text) && i < 9; i++) { await sleep(10000); r = await go(); }
        const id = (UUID.exec(r.text) || [])[0]; if (r.error || !id) { console.log(n, 'REFUSED', r.text.slice(0, 500)); return; }
        ids[n] = { id, tool: s.tool || 'create_topdown_tileset', est }; save('ids.json', ids); console.log(n, id);
      })().catch((e) => console.log(n, 'ERROR', e.message.slice(0, 300))));
    }
    await Promise.all(jobs);
    console.log('balance', balance());
  } else if (cmd === 'fetch' || cmd === 'status') {
    const out = { create_topdown_tileset: 'sheets', create_map_object: 'objects', create_building_kit: 'kits', create_tiles_pro: 'tiles' };
    let left = 0;
    for (const [n, r] of Object.entries(ids)) {
      if (names.length && !names.includes(n)) continue;
      // An object pack: every candidate selected (free), each saved as DIR/decor/<name>/<frame>.png.
      if (r.tool === 'create_1_direction_object') {
        const pd = path.join(dir, 'decor', n);
        if (!r.items) {
          if (cmd === 'status' || !/status: review/.test(call('get_object', { object_id: r.id }).text)) { left++; continue; }
          const t = call('select_object_frames', { object_id: r.id, indices: [...Array(16).keys()] }).text, list = (/new_ids: (.*)/.exec(t) || [])[1];
          if (!list) { console.log(n, 'not selected:', t.slice(0, 200)); left++; continue; }
          r.items = list.split(', '); save('ids.json', ids);
        }
        fs.mkdirSync(pd, { recursive: true }); let miss = 0;
        r.items.forEach((id, i) => { const f = path.join(pd, i + '.png'); if (!fs.existsSync(f) && (cmd === 'status' || !curl(`https://api.pixellab.ai/mcp/objects/${id}/download`, f))) miss++; });
        if (miss) left++; else if (cmd === 'fetch' && !r.done) { r.done = true; save('ids.json', ids); console.log(n, 'ok'); }
        continue;
      }
      const d = path.join(dir, out[r.tool] || 'objects'); fs.mkdirSync(d, { recursive: true });
      const f = path.join(d, n + (['kits', 'tiles'].includes(path.basename(d)) ? '.zip' : '.png'));
      if (fs.existsSync(f)) continue;
      if (cmd === 'status') { left++; continue; }
      let ok;
      if (r.tool === 'create_topdown_tileset') ok = curl(`https://api.pixellab.ai/mcp/tilesets/${r.id}/image?inline=true`, f) && curl(`https://api.pixellab.ai/mcp/tilesets/${r.id}/metadata`, f.replace(/\.png$/, '.meta.json'));
      else if (r.tool === 'create_map_object') ok = curl(`https://api.pixellab.ai/mcp/map-objects/${r.id}/download`, f);
      else ok = curl(`https://api.pixellab.ai/mcp/tiles-pro/${r.id}/download`, f);
      if (!ok) { fs.rmSync(f, { force: true }); left++; } else console.log(n, 'ok');
    }
    console.log(`${left} not ready; balance ${balance()}`);
  }
})();
