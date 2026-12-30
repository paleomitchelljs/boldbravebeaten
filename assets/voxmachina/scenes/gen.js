// Single pictures for the Vox Machina scenes (backdrops, sheets, poses). Jobs: jobs.json, name -> {tool, args}; an arg
// "@file.png" is sent as base64. Ids and cost: made.json. Refuses past the cap.
//   node assets/voxmachina/scenes/gen.js run NAME...    launch, wait, save raw/NAME.png (raw/NAME-N.png for a clip)
//   node assets/voxmachina/scenes/gen.js fetch NAME...  only wait and save | spent
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { call, callAsync } = require('../../../tools/pixellab.js');
const at = (f) => path.join(__dirname, f), J = (f, d) => (fs.existsSync(at(f)) ? JSON.parse(fs.readFileSync(at(f), 'utf8')) : d);
const jobs = J('jobs.json', {}), made = J('made.json', []), cap = 100, start = 8655; // the user, 2026-12-30: up to 100 on the scene trial, from this balance
const save = () => fs.writeFileSync(at('made.json'), JSON.stringify(made, null, 1) + '\n');
const spent = () => start - +/generations_remaining: (\d+)/.exec(call('get_balance').text)[1];
const [cmd, ...names] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function fetch1(n) {
  const m = made.filter((x) => x.name === n).pop();
  for (let i = 0; i < 14; i++) {
    const r = await callAsync('get_image', { job_id: m.id });
    const urls = [...new Set(r.text.match(/https?:\/\/[^\s)"'\]]+/g) || [])];
    const pics = (r.content || []).filter((c) => c.type === 'image');
    if (/completed/i.test(r.text) || pics.length) {
      fs.writeFileSync(at(`raw/${n}.txt`), r.text);
      const dl = urls.filter((u) => /api\.pixellab\.ai/.test(u) && /download|png|image|gif|zip/i.test(u));
      let k = 0;
      for (const u of dl) { const f = at(`raw/${n}${dl.length > 1 ? '-' + k : ''}.png`); try { execFileSync('curl', ['-sS', '-f', '--max-time', '60', '-o', f, u]); k++; } catch (e) { /* next */ } }
      if (!k) pics.forEach((p, i2) => fs.writeFileSync(at(`raw/${n}${pics.length > 1 ? '-' + i2 : ''}.png`), Buffer.from(p.data, 'base64')));
      return console.log(`${n}: ${k} files, ${pics.length} inline`);
    }
    if (/failed|error/i.test(r.text)) return console.log(`${n}: ${r.text.slice(0, 400)}`);
    await sleep(3000);
  }
  console.log(`${n}: still running`);
}
(async () => {
  if (cmd === 'spent') return console.log(`${spent()} of ${cap}`);
  if (cmd === 'run') {
    const s = spent(); if (s + names.length > cap) { console.log(`${names.length} more would pass the cap: ${s} of ${cap}`); process.exit(1); }
    await Promise.all(names.map(async (n) => {
      const j = jobs[n]; if (!j) throw new Error(`no ${n} in jobs.json`);
      const args = Object.fromEntries(Object.entries(j.args).map(([k, v]) => [k, typeof v === 'string' && v[0] === '@' ? fs.readFileSync(at(v.slice(1))).toString('base64') : v]));
      const r = await callAsync(j.tool, args), id = (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/.exec(r.text) || [])[0];
      if (r.error || !id) return console.log(`${n}: ERROR ${r.text.slice(0, 500)}`);
      made.push({ name: n, tool: j.tool, id }); console.log(n, id);
    }));
    save();
  }
  await Promise.all(names.filter((n) => made.some((m) => m.name === n)).map(fetch1));
  console.log(`spent ${spent()} of ${cap}`);
})();
