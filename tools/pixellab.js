#!/usr/bin/env node
// Calls a PixelLab MCP tool over HTTP, for sessions with no `pixellab` MCP server (the cloud). The token is the
// environment's network secret for api.pixellab.ai (the proxy adds it), or PIXELLAB_TOKEN where there is no proxy.
//   node tools/pixellab.js tools                      the tool names
//   node tools/pixellab.js schema TOOL                a tool's description and arguments
//   node tools/pixellab.js TOOL '{"arg": ...}'        call it (or @file.json); prints its text
'use strict';
const fs = require('fs');
const { execFileSync, execFile } = require('child_process');
const URL_ = 'https://api.pixellab.ai/mcp';
function rpc(method, params) {
  const args = ['-sS', '--max-time', '600', '-X', 'POST', URL_, '-H', 'content-type: application/json', '-H', 'accept: application/json, text/event-stream', '--data-binary', '@-'];
  if (process.env.PIXELLAB_TOKEN) args.push('-H', `Authorization: Bearer ${process.env.PIXELLAB_TOKEN}`);
  const out = execFileSync('curl', args, { input: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), maxBuffer: 1 << 28 }).toString();
  const line = out.split('\n').filter((l) => l.startsWith('data:')).map((l) => JSON.parse(l.slice(5))).find((m) => m.id === 1) || JSON.parse(out);
  if (line.error) throw new Error(JSON.stringify(line.error));
  return line.result;
}
const call = (name, args) => { const r = rpc('tools/call', { name, arguments: args || {} }); return { error: !!r.isError, text: (r.content || []).map((c) => (c.type === 'text' ? c.text : `[${c.type}]`)).join('\n'), content: r.content }; };
// The same, not waiting on one another (Promise.all).
const callAsync = (name, args) => new Promise((res, rej) => {
  const a = ['-sS', '--max-time', '600', '-X', 'POST', URL_, '-H', 'content-type: application/json', '-H', 'accept: application/json, text/event-stream', '--data-binary', '@-'];
  if (process.env.PIXELLAB_TOKEN) a.push('-H', `Authorization: Bearer ${process.env.PIXELLAB_TOKEN}`);
  const p = execFile('curl', a, { maxBuffer: 1 << 28 }, (err, out) => { if (err) return rej(err); try { const l = out.split('\n').filter((x) => x.startsWith('data:')).map((x) => JSON.parse(x.slice(5))).find((m) => m.id === 1) || JSON.parse(out); if (l.error) return rej(new Error(JSON.stringify(l.error))); res({ error: !!l.result.isError, text: (l.result.content || []).map((c) => (c.type === 'text' ? c.text : `[${c.type}]`)).join('\n'), content: l.result.content }); } catch (e) { rej(e); } });
  p.stdin.end(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args || {} } }));
});
module.exports = { rpc, call, callAsync };
if (require.main === module) {
  const [cmd, a] = process.argv.slice(2);
  if (!cmd) { console.error('usage: node tools/pixellab.js tools | schema TOOL | TOOL {json}'); process.exit(2); }
  if (cmd === 'tools') for (const t of rpc('tools/list', {}).tools) console.log(t.name);
  else if (cmd === 'schema') { const t = rpc('tools/list', {}).tools.find((x) => x.name === a); console.log(t ? t.description + '\n' + JSON.stringify(t.inputSchema, null, 1) : 'no such tool'); }
  else { const r = call(cmd, a ? JSON.parse(a.startsWith('@') ? fs.readFileSync(a.slice(1), 'utf8') : a) : {}); console.log(r.text); if (r.error) process.exit(1); }
}
