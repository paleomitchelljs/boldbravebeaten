// Flag audit: every flag the content sets and every flag it reads, with where. Lists flags read but never set (dead
// conditions; exit 1) and set but never read (hooks for later quests). node tools/flags.js [--all] [--json]
const path = require('path');
const repo = path.resolve(__dirname, '..');
process.chdir(repo + '/tests');
require(repo + '/tests/load.js');
const G = globalThis.BBB;
const fs = require('fs');

const set = {}, read = {};
const add = (m, f, at) => { if (typeof f !== 'string' || !f) return; (m[f] = m[f] || new Set()).add(at); };
const each = (v, fn) => (Array.isArray(v) ? v : [v]).forEach(fn);
const seen = new Set();
// at: the top-level content key and the first id under it ("npcs.mboa").
function walk(o, keys) {
  if (!o || typeof o !== 'object' || seen.has(o)) return;
  seen.add(o);
  const at = keys.slice(0, 3).join('.');
  const parent = keys[keys.length - 1];
  if (Array.isArray(o)) { o.forEach((v, i) => walk(v, keys)); return; }
  for (const [k, v] of Object.entries(o)) {
    if (k === 'sets' || k === 'reveals') each(v, (f) => add(set, f, at));
    else if (k === 'flags' && Array.isArray(v) && v.every((x) => typeof x === 'string')) each(v, (f) => add(set, f, at));
    else if (k === 'flag' && parent === 'gives') add(set, v, at);
    else if (k === 'flag' || k === 'noflag') each(v, (f) => add(read, f, at));
    else if (k === 'peaceFlags') each(v, (f) => { add(read, f, at); add(set, f, at + ' (pacified)'); });
    else if (k === 'peaceFlag') add(read, v, at);
    walk(v, keys.concat(k));
  }
}
walk(G.Content, []);
// Flags read in code.
for (const f of fs.readdirSync(repo + '/src', { recursive: true }).filter((f) => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(repo, 'src', f), 'utf8');
  for (const m of src.matchAll(/\.flags\.([a-z_0-9]+)/g)) add(read, m[1], 'src/' + f);
}

const all = [...new Set([...Object.keys(set), ...Object.keys(read)])].sort();
const unset = all.filter((f) => read[f] && !set[f]);
const unread = all.filter((f) => set[f] && !read[f]);
const fmt = (s) => [...s].slice(0, 4).join(', ') + (s.size > 4 ? ` +${s.size - 4}` : '');
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(Object.fromEntries(all.map((f) => [f, { set: [...(set[f] || [])], read: [...(read[f] || [])] }])), null, 1));
} else {
  console.log(`${all.length} flags: ${unset.length} read but never set, ${unread.length} set but never read.`);
  console.log('\nRead, never set:'); for (const f of unset) console.log(`  ${f}  <- ${fmt(read[f])}`);
  console.log('\nSet, never read:'); for (const f of unread) console.log(`  ${f}  <- ${fmt(set[f])}`);
  if (process.argv.includes('--all')) { console.log('\nAll:'); for (const f of all) console.log(`  ${f}  set ${fmt(set[f] || new Set())}  read ${fmt(read[f] || new Set())}`); }
}
process.exitCode = unset.length ? 1 : 0;
