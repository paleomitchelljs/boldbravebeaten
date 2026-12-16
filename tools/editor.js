#!/usr/bin/env node
// The editors (editor.html): a map editor (an overworld cell or a dungeon, tiles and decor) and a character editor
// (NPCs, foes, monsters, heroes: stats, gear, names, sprites). Serves this folder on localhost and writes the edits
// into data/*.yaml through src/data/yamledit.js (only the entries changed; comments and the rest stay).
//   node tools/editor.js [--port 8790] [--no-open]        opens editor.html in Chrome
// A saved overworld place is added to assets/world/w1-layout.yaml `keep`, so tools/worldgen.js keeps it as edited.
// Nothing is committed: review with git diff.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const repo = path.resolve(__dirname, '..');
require(path.join(repo, 'src/data/yaml.js'));
require(path.join(repo, 'src/data/yamledit.js'));
const Y = globalThis.BBB.Yaml, E = globalThis.BBB.YamlEdit;
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const PORT = Number(arg('--port', 8790));
const LAYOUT = path.join(repo, 'assets/world/w1-layout.yaml');
// Files written by a generator and overwritten on its next run: saving says so.
const GENERATED = { 'data/citizens.yaml': 'tools/citygen.js', 'data/cities.yaml': 'tools/citygen.js' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.yaml': 'text/yaml; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };

function body(req) {
  return new Promise((ok, no) => { let s = ''; req.on('data', (d) => { s += d; if (s.length > 20e6) no(new Error('too big')); }); req.on('end', () => ok(s)); req.on('error', no); });
}
const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
const dataFile = (f) => { if (!/^data\/[a-z0-9_-]+\.yaml$/.test(f || '')) throw new Error('not a data file: ' + f); const p = path.join(repo, f); if (!fs.existsSync(p)) throw new Error('no such file: ' + f); return p; };

// {file, path, value, fields}: one entry set (value), deleted (value absent), or (fields: true) written field by field.
function setEntry(q) {
  const p = dataFile(q.file), before = fs.readFileSync(p, 'utf8');
  const after = q.fields ? E.setFields(before, q.path, q.value) : E.setPath(before, q.path, q.value);
  const got = E.getPath(after, q.path);   // parses the whole file: a write that breaks it is refused
  if (JSON.stringify(got) !== JSON.stringify(q.value)) throw new Error('the written entry reads back differently; not saved');
  if (after !== before) fs.writeFileSync(p, after);
  return { changed: after !== before, lines: diffCount(before, after), generated: GENERATED[q.file] || null };
}
// Lines changed: those of one side not matched by an equal line of the other (a line inserted shifts no count).
function diffCount(a, b) {
  const n = {};
  for (const l of a.split('\n')) n[l] = (n[l] || 0) + 1;
  for (const l of b.split('\n')) n[l] = (n[l] || 0) - 1;
  const v = Object.values(n);
  return Math.max(v.filter((x) => x > 0).reduce((s, x) => s + x, 0), v.filter((x) => x < 0).reduce((s, x) => s - x, 0));
}

// Adds a place to the layout's keep list (worldgen copies it from data/outdoors.yaml as it is).
function keep(id) {
  const t = fs.readFileSync(LAYOUT, 'utf8'), m = t.match(/^keep: \[([^\]]*)\](.*)$/m);
  if (!m) throw new Error('no `keep: [...]` line in the layout');
  const ids = m[1].split(',').map((s) => s.trim()).filter(Boolean);
  if (ids.includes(id)) return { added: false };
  ids.push(id);
  fs.writeFileSync(LAYOUT, t.replace(m[0], `keep: [${ids.join(', ')}]${m[2]}`));
  return { added: true };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (req.method === 'POST') {
      if (req.headers.origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.origin)) return send(res, 403, { error: 'origin' });
      const q = JSON.parse(await body(req) || '{}');
      if (url.pathname === '/api/set') return send(res, 200, setEntry(q));
      if (url.pathname === '/api/keep') return send(res, 200, keep(String(q.place)));
      return send(res, 404, { error: 'no such call' });
    }
    if (url.pathname === '/api/ping') return send(res, 200, { ok: true });
    let f = decodeURIComponent(url.pathname);
    if (f.endsWith('/')) f += 'editor.html';
    const p = path.join(repo, path.normalize(f));
    if (!p.startsWith(repo + path.sep) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(p).pipe(res);
  } catch (e) { send(res, 400, { error: e.message }); }
});
server.listen(PORT, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${PORT}/editor.html`;
  console.log(`editors at ${url} (ctrl-c stops)`);
  if (process.argv.includes('--no-open')) return;
  if (process.platform === 'darwin') execFile('open', ['-a', 'Google Chrome', url], (e) => { if (e) execFile('open', [url]); });
  else execFile('xdg-open', [url], () => {});
});

module.exports = { setEntry, keep };
