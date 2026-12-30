// The Vox Machina book sprites on PixelLab. Prompts and the cap: cast.json. Ids and spend: ids.json.
//   node assets/voxmachina/make.js launch NAME...   create (refused past the cap); a second try is a new id
//   node assets/voxmachina/make.js status           what each id is doing; tags the finished ones
//   node assets/voxmachina/make.js keep NAME=TRY... which try is the character; the rest are tagged spare
//   node assets/voxmachina/make.js spent
// Pull: node tools/pixellab-pull.js --dir=assets/voxmachina/sprites
'use strict';
const fs = require('fs'), path = require('path');
const { call, callAsync } = require('../../tools/pixellab.js');
const at = (f) => path.join(__dirname, f);
const cast = JSON.parse(fs.readFileSync(at('cast.json'), 'utf8'));
const ids = fs.existsSync(at('ids.json')) ? JSON.parse(fs.readFileSync(at('ids.json'), 'utf8')) : { start: null, made: [] };
const save = () => fs.writeFileSync(at('ids.json'), JSON.stringify(ids, null, 2) + '\n');
const balance = () => +/generations_remaining: (\d+)/.exec(call('get_balance').text)[1];
const v3 = (n) => (n <= 90 ? 2 : n <= 128 ? 3 : 99), flash = (n) => (n <= 88 ? 6 : n <= 96 ? 7 : n <= 128 ? 8 : 99);
const [cmd, ...names] = process.argv.slice(2);

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const anchor = () => fs.readFileSync(at('style-anchor.png')).toString('base64'); // 80 px of Keyleth: must fit the canvas

(async () => {
if (cmd === 'launch') {
  if (ids.start == null) { ids.start = balance(); save(); }
  const price = (n) => { const c = cast.cast[n]; if (!c) throw new Error(`no ${n} in cast.json`); return c.ref ? 1 : c.bear ? flash(c.size) : v3(c.size); };
  const more = names.reduce((s, n) => s + price(n), 0), spent = ids.made.reduce((s, m) => s + m.cost, 0); // by price: scenes/gen.js spends from the same balance under its own cap
  if (spent + more > cast.cap) { console.log(`${more} more would pass the cap of ${cast.cap} (spent ${spent})`); process.exit(1); }
  await Promise.all(names.map(async (n) => {
    const c = cast.cast[n];
    const r = c.bear
      ? await callAsync('create_character_pro_flash', { description: c.description, name: `VM ${n}`, template_id: 'bear', seed: ids.made.length, width: c.size, height: c.size, view: cast.view, style_image: { base64: anchor() }, style_options: { color_palette: false, outline: true, detail: true, shading: true } })
      : await callAsync('create_character', c.ref // a front view already drawn: kept as the south view, the rest drawn from it
        ? { description: c.description, name: `VM ${n}`, mode: 'v3', view: cast.view, reference_image_base64: fs.readFileSync(at(c.ref)).toString('base64') }
        : { description: c.description, name: `VM ${n}`, mode: 'v3', size: c.size, view: cast.view, outline: 'selective outline', detail: 'high detail' });
    // The bear's reply names its job first: take the character's id where it is labelled.
    const id = (new RegExp(`character_id\\W+(${UUID})`).exec(r.text) || new RegExp(`(${UUID})`).exec(r.text) || [])[1];
    console.log(`${n}: ${r.error || !id ? 'ERROR ' + r.text : id}`);
    if (!r.error && id) ids.made.push({ name: n, id, size: c.size, cost: price(n), tagged: false });
  }));
  save();
} else if (cmd === 'status') {
  await Promise.all(ids.made.filter((m) => !m.tagged).map(async (m) => {
    const t = (await callAsync('get_character', { character_id: m.id })).text;
    const done = /rotations/i.test(t) && !/status: *(processing|pending)/i.test(t);
    if (done) m.tagged = !(await callAsync('update_character_tags', { character_id: m.id, tags: cast.tags })).error;
    console.log(`${m.name} ${m.id} ${done ? 'done' : t.split('\n').slice(0, 4).join(' | ')}${m.tagged ? ' tagged' : ''}`);
  }));
  save(); console.log(`${ids.made.filter((m) => m.tagged).length} of ${ids.made.length} done and tagged`);
} else if (cmd === 'keep') {
  // keep NAME=TRY...: the try (1 is the first made) that is the character; the others are tagged spare. Writes exports.json.
  ids.keep = Object.assign(ids.keep || {}, Object.fromEntries(names.map((a) => a.split('=')).map(([n, t]) => [n, ids.made.filter((m) => m.name === n)[t - 1].id])));
  save();
  fs.writeFileSync(at('sprites/exports.json'), JSON.stringify({ _: 'Vox Machina book sprites, not game art. Pull: node tools/pixellab-pull.js --dir=assets/voxmachina/sprites', ...ids.keep }, null, 2) + '\n');
  const bad = (await Promise.all(ids.made.map((m) => callAsync('update_character_tags', { character_id: m.id, tags: [...cast.tags, ids.keep[m.name] === m.id ? 'keeper' : 'spare'] })))).filter((r) => r.error);
  for (const m of ids.made) m.tagged = true;
  save(); console.log(`${Object.keys(ids.keep).length} kept, ${ids.made.length} tagged, ${bad.length} failed`);
} else if (cmd === 'spent') console.log(`by price ${ids.made.reduce((s, m) => s + m.cost, 0)}, by balance ${ids.start - balance()} of ${cast.cap}`);
else console.log('launch NAME... | status | keep NAME=TRY... | spent');
})();
