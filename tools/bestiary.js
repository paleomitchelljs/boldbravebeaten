#!/usr/bin/env node
// The bestiary: one card per figure art (data/art.yaml), with who wears it (heroes, monsters, foe templates, NPCs,
// townsfolk), where they turn up (places and outdoor maps), and the figures still wanted (docs/guide/SPRITES.md tables
// with a Plan | Who | Want | Stand-in header; a row whose Who starts "~~" is done) as cards with a "?".
//   node tools/bestiary.js out.html
// Sprites are embedded (data: URIs), so the page stands alone. Pixellab art: the south standing view; creature
// sheets: the idle sheet's first frame.
'use strict';
const fs = require('fs');
const path = require('path');
require('../src/data/yaml.js');
const Y = globalThis.BBB.Yaml;
const repo = path.join(__dirname, '..');
const read = (f) => Y.parse(fs.readFileSync(path.join(repo, f), 'utf8'));
const out = process.argv[2];
if (!out) { console.error('usage: node tools/bestiary.js out.html'); process.exit(1); }

const art = read('data/art.yaml'), monsters = read('data/monsters.yaml'), foes = read('data/foes.yaml');
const npcs = read('data/npcs.yaml'), citizens = read('data/citizens.yaml');
const places = Object.assign({}, read('data/places.yaml'), read('data/outdoors.yaml'));
const cities = read('assets/world/cities.yaml');
const townName = {};
for (const [id, p] of Object.entries(places)) if (p && p.name) townName[id] = p.name;

// Where each monster, foe template and NPC turns up: place id -> count.
const seen = { monster: {}, template: {}, npc: {} };
function walk(o, pid) {
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o)) { o.forEach((v) => walk(v, pid)); return; }
  for (const k of ['monster', 'template', 'npc']) if (typeof o[k] === 'string') {
    const m = seen[k][o[k]] = seen[k][o[k]] || {}; m[pid] = (m[pid] || 0) + 1;
  }
  for (const v of Object.values(o)) walk(v, pid);
}
for (const [id, p] of Object.entries(places)) walk(p, id);
const where = (k, id) => Object.entries(seen[k][id] || {}).map(([p, n]) => ({ p, name: (places[p] && places[p].name) || p, n }));

// Who wears each art key.
const users = {};
const use = (key, u) => { if (key) (users[key] = users[key] || []).push(u); };
for (const [id, m] of Object.entries(monsters)) if (m && m.sprite) use(m.sprite.art, { kind: 'Monster', id, name: m.name || id, blurb: m.blurb, tier: m.tier, level: m.level, where: where('monster', id) });
for (const [id, f] of Object.entries(foes)) if (f && f.sprite) use(f.sprite.art, { kind: 'Foe', id, name: f.name || id, where: where('template', id) });
for (const [id, n] of Object.entries(npcs)) if (n && n.sprite) use(n.sprite.art, { kind: 'NPC', id, name: n.name || id, blurb: n.look, where: where('npc', id) });
// Townsfolk: one line per title and town, with a head count.
const folk = {};
for (const [id, c] of Object.entries(citizens)) {
  if (!c || !c.sprite || !c.sprite.art) continue;
  const town = id.split('_')[0], k = c.sprite.art + '|' + c.title + '|' + town;
  folk[k] = folk[k] || { key: c.sprite.art, title: c.title, town, n: 0 };
  folk[k].n++;
}
const tName = (t) => { const T = (cities.towns || cities)[t]; return (T && T.name) || t.charAt(0).toUpperCase() + t.slice(1); };
for (const f of Object.values(folk)) use(f.key, { kind: 'Townsfolk', name: f.title, where: [{ name: tName(f.town), n: f.n }] });

// The picture of an art key, as a data URI and how to show it.
function picture(key, def) {
  if (def.type === 'pixellab') {
    for (const d of ['south', 'south-east', 'south-west', 'east']) {
      const f = path.join(repo, def.dir, 'rotations', d + '.png');
      if (fs.existsSync(f)) return { uri: 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'), sheet: false };
    }
    return null;
  }
  const f = path.join(repo, 'art/characters/creatures', key + '-idle.png');
  if (!fs.existsSync(f)) return null;
  return { uri: 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'), sheet: true };
}

// Group: the first that fits.
function group(key, def, us) {
  if (def.hero) return 'Heroes';
  const kinds = new Set(us.map((u) => u.kind));
  if (kinds.has('Monster')) return 'Monsters';
  if (kinds.has('Foe')) return 'Foes';
  if (kinds.has('NPC')) return 'People';
  if (kinds.has('Townsfolk')) return 'Townsfolk';
  return def.party ? 'Heroes' : 'Unused';
}

const cards = [];
for (const [key, def] of Object.entries(art)) {
  if (!def || typeof def !== 'object') continue;
  const us = users[key] || [];
  cards.push({ key, def, us, group: group(key, def, us), pic: picture(key, def), name: def.hero || def.name || key });
}

// Stock figures: monsters, foe templates and NPCs with no art of their own (a `kind` alone); packs (`group`) aside.
const stock = [];
for (const [file, kind, data, wk] of [['monsters', 'Monster', monsters, 'monster'], ['foes', 'Foe', foes, 'template'], ['npcs', 'NPC', npcs, 'npc']]) {
  for (const [id, r] of Object.entries(data)) {
    if (!r || typeof r !== 'object' || r.group || (r.sprite && r.sprite.art)) continue;
    stock.push({ id, kind, name: r.name || id, blurb: r.blurb || r.look, tier: r.tier, level: r.level, fig: (r.sprite && r.sprite.kind) || 'default', where: where(wk, id) });
  }
}

// Wanted: rows of the SPRITES.md tables headed Plan | Who | Want | Stand-in.
const wanted = [];
{
  const lines = fs.readFileSync(path.join(repo, 'docs/guide/SPRITES.md'), 'utf8').split('\n');
  let on = false;
  for (const l of lines) {
    if (/^\| Plan \| Who \| Want \| Stand-in \|/.test(l)) { on = true; continue; }
    if (!l.startsWith('|')) { on = false; continue; }
    if (!on || /^\|---/.test(l)) continue;
    const [plan, who, want, stand] = l.split('|').slice(1, -1).map((s) => s.trim());
    if (who.startsWith('~~')) continue;
    wanted.push({ plan: plan === 'user' ? 'For you to make' : (places[plan] && places[plan].name) || plan.replace(/_/g, ' '), who, want, stand: stand.replace(/`/g, '') });
  }
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ORDER = ['Monsters', 'Foes', 'People', 'Townsfolk', 'Heroes', 'Unused'];
const BLURB = {
  Monsters: 'Creatures with a stat block in monsters.yaml. Tier, level and the places they appear.',
  Foes: 'Templates for generated human foes: bandits, guards, cutthroats.',
  People: 'Named characters you can talk to.',
  Townsfolk: 'Generated townsfolk, by title and town.',
  Heroes: 'Hero art: one hero each, never worn by anyone else.',
  Unused: 'Art in the catalogue that nothing wears yet.',
  Wanted: 'Planned figures without their own art. Each one shows on the map as its stand-in until made.',
  Stock: 'Characters with no art of their own: the game draws them as a stock figure (the kind named), tinted.',
};

function placeList(ws, max = 6) {
  if (!ws.length) return '';
  const s = ws.slice().sort((a, b) => b.n - a.n);
  const shown = s.slice(0, max).map((w) => esc(w.name) + (w.n > 1 ? ` <span class="x">×${w.n}</span>` : '')).join(', ');
  return shown + (s.length > max ? `, <span class="x">+${s.length - max} more</span>` : '');
}
function userLine(u) {
  const tag = u.kind === 'Monster' && u.tier ? `Tier ${['', 'I', 'II', 'III', 'IV', 'V'][u.tier] || u.tier}${u.level ? ' · L' + u.level : ''}` : u.kind;
  const w = placeList(u.where);
  return `<li><span class="who">${esc(u.name)}</span> <span class="tag">${esc(tag)}</span>${u.blurb ? `<p class="blurb">${esc(u.blurb)}</p>` : ''}${w ? `<p class="where">${w}</p>` : ''}</li>`;
}
function card(c) {
  const p = c.pic;
  const img = !p ? '<div class="pic none">?</div>'
    : p.sheet ? `<div class="pic"><div class="sheet" style="background-image:url(${p.uri})"></div></div>`
      : `<div class="pic"><img alt="" src="${p.uri}"></div>`;
  const total = c.us.reduce((n, u) => n + u.where.reduce((m, w) => m + w.n, 0), 0);
  const search = [c.key, c.name, ...c.us.map((u) => u.name + ' ' + u.where.map((w) => w.name).join(' '))].join(' ').toLowerCase();
  return `<article class="card" data-s="${esc(search)}">${img}<div class="body"><h3>${esc(c.name)}</h3><p class="key">${esc(c.key)}${c.def.party ? ' · party' : ''}${total ? ` · seen ${total}×` : ''}</p>${c.us.length ? `<ul>${c.us.map(userLine).join('')}</ul>` : ''}</div></article>`;
}
function wantCard(w) {
  const search = [w.who, w.plan, w.want, w.stand].join(' ').toLowerCase();
  return `<article class="card wanted" data-s="${esc(search)}"><div class="pic none">?</div><div class="body"><h3>${esc(w.who)}</h3><p class="key">${esc(w.plan)}</p><p class="blurb">${esc(w.want)}</p><p class="where">Stand-in: ${esc(w.stand)}</p></div></article>`;
}

function stockCard(u) {
  const search = [u.name, u.id, u.kind, ...u.where.map((w) => w.name)].join(' ').toLowerCase();
  const tag = u.kind === 'Monster' && u.tier ? `Tier ${['', 'I', 'II', 'III', 'IV', 'V'][u.tier] || u.tier}${u.level ? ' · L' + u.level : ''}` : u.kind;
  const w = placeList(u.where);
  return `<article class="card wanted" data-s="${esc(search)}"><div class="pic none">?</div><div class="body"><h3>${esc(u.name)}</h3><p class="key">${esc(u.id)} · <span class="tag">${esc(tag)}</span></p>${u.blurb ? `<p class="blurb">${esc(u.blurb)}</p>` : ''}${w ? `<p class="where">${w}</p>` : ''}<p class="where">Stock figure: ${esc(u.fig)}</p></div></article>`;
}

const groups = ORDER.map((g) => ({ g, cs: cards.filter((c) => c.group === g).sort((a, b) => a.name.localeCompare(b.name)) })).filter((x) => x.cs.length);
const nav = [...groups.map((x) => `<a href="#${x.g.toLowerCase()}">${x.g} <span>${x.cs.length}</span></a>`), `<a href="#wanted">Wanted <span>${wanted.length}</span></a>`, `<a href="#stock">Stock figures <span>${stock.length}</span></a>`].join('');
const sections = groups.map((x) => `<section id="${x.g.toLowerCase()}"><header><h2>${x.g}</h2><p>${BLURB[x.g]}</p></header><div class="grid">${x.cs.map(card).join('')}</div></section>`).join('')
  + `<section id="wanted"><header><h2>Wanted</h2><p>${BLURB.Wanted}</p></header><div class="grid">${wanted.map(wantCard).join('')}</div></section>`
  + `<section id="stock"><header><h2>Stock figures</h2><p>${BLURB.Stock}</p></header><div class="grid">${stock.sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)).map(stockCard).join('')}</div></section>`;
const date = new Date().toISOString().slice(0, 10);

const html = `<title>Bold Brave Beaten Bestiary</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Silkscreen&family=Alegreya+Sans:ital,wght@0,400;0,500;0,700;1,400&display=swap">
<style>
/* Layout: a field ledger. Sticky index of sections, then a grid of cards: sprite on a ground swatch, name, who wears it, where. */
:root {
  --bg: #e9e6dc; --panel: #f6f4ee; --ink: #23261f; --muted: #6a6c60; --line: #cfcbbd; --accent: #4f6b3a; --ground: #7d8f5c; --ground2: #6f8150; --q: #9a8f74;
  --display: "Silkscreen", ui-monospace, monospace; --body: "Alegreya Sans", system-ui, sans-serif;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #171a15; --panel: #20241d; --ink: #e4e2d6; --muted: #9a9c8c; --line: #343a2f; --accent: #9dbb7c; --ground: #3c4a2c; --ground2: #34412a; --q: #8c8468; color-scheme: dark } }
:root[data-theme="dark"] { --bg: #171a15; --panel: #20241d; --ink: #e4e2d6; --muted: #9a9c8c; --line: #343a2f; --accent: #9dbb7c; --ground: #3c4a2c; --ground2: #34412a; --q: #8c8468; color-scheme: dark }
body { background: var(--bg); color: var(--ink); font: 16px/1.4 var(--body); padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); padding-block: 0 48px; }
body::before { content: ""; position: fixed; inset: 0 0 auto; height: env(safe-area-inset-top, 0px); z-index: 10; background: var(--bg); }
.top { max-width: 1240px; margin: 0 auto; padding-block: 28px 8px; }
h1 { font: 400 clamp(22px, 4vw, 34px)/1.1 var(--display); margin: 0; letter-spacing: 0.02em; text-wrap: balance; }
.lede { color: var(--muted); margin: 8px 0 0; max-width: 65ch; }
.bar { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; background: var(--bg); border-bottom: 1px solid var(--line); }
.bar .in { max-width: 1240px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; padding-block: 10px; }
.bar nav { display: flex; flex-wrap: wrap; gap: 4px 14px; }
.bar a { color: var(--ink); text-decoration: none; font: 400 12px var(--display); letter-spacing: 0.04em; }
.bar a span { color: var(--muted); }
.bar a:hover, .bar a:focus-visible { color: var(--accent); }
.bar input { margin-left: auto; font: inherit; padding: 6px 10px; border: 1px solid var(--line); background: var(--panel); color: var(--ink); border-radius: 4px; min-width: 0; width: 220px; max-width: 100%; }
main { max-width: 1240px; margin: 0 auto; }
section header { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; padding-block: 28px 12px; }
h2 { font: 400 18px var(--display); margin: 0; letter-spacing: 0.04em; }
section header p { margin: 0; color: var(--muted); }
.grid { columns: 280px; column-gap: 12px; }
.card { display: grid; grid-template-columns: 96px 1fr; gap: 12px; background: var(--panel); border: 1px solid var(--line); border-radius: 6px; padding: 10px; min-width: 0; break-inside: avoid; margin-bottom: 12px; }
.card[hidden] { display: none; }
.pic { width: 96px; height: 96px; border-radius: 4px; background: repeating-linear-gradient(45deg, var(--ground) 0 8px, var(--ground2) 8px 16px); display: grid; place-items: center; overflow: hidden; }
.pic img { width: 96px; height: 96px; object-fit: contain; image-rendering: pixelated; }
.pic .sheet { width: 96px; height: 96px; background-size: 200% 100%; background-position: 0 0; background-repeat: no-repeat; image-rendering: pixelated; }
.pic.none { background: transparent; border: 2px dashed var(--q); color: var(--q); font: 400 54px var(--display); }
.body { min-width: 0; }
h3 { margin: 0; font-size: 17px; font-weight: 700; line-height: 1.2; }
.key { margin: 2px 0 6px; color: var(--muted); font-size: 13px; font-variant-numeric: tabular-nums; }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.who { font-weight: 500; }
.tag { font: 400 10px var(--display); color: var(--accent); letter-spacing: 0.04em; margin-left: 4px; }
.blurb { margin: 2px 0 0; font-size: 14px; font-style: italic; color: var(--ink); }
.where { margin: 2px 0 0; font-size: 13px; color: var(--muted); }
.x { font-variant-numeric: tabular-nums; }
.empty { color: var(--muted); padding: 24px 0; }
@media (max-width: 420px) { .bar input { width: 100%; margin-left: 0; } }
</style>
<div class="top"><h1>Bestiary</h1><p class="lede">Every figure drawn in Bold Brave Beaten, who wears it and where they turn up; then the figures still waiting for art. Built ${date} from data/ by tools/bestiary.js.</p></div>
<div class="bar"><div class="in"><nav>${nav}</nav><input id="q" type="search" placeholder="Search names and places" aria-label="Search names and places"></div></div>
<main>${sections}<p class="empty" id="none" hidden>Nothing matches.</p></main>
<script>
const q = document.getElementById('q'), cards = [...document.querySelectorAll('.card')], none = document.getElementById('none');
q.addEventListener('input', () => {
  const t = q.value.trim().toLowerCase(); let any = false;
  for (const c of cards) { const ok = !t || c.dataset.s.includes(t); c.hidden = !ok; any = any || ok; }
  for (const s of document.querySelectorAll('section')) s.hidden = !s.querySelector('.card:not([hidden])');
  none.hidden = any;
});
</script>
`;
fs.writeFileSync(out, html);
const counts = groups.map((x) => x.g + ' ' + x.cs.length).join(', ');
console.log(`${out}: ${cards.length} art, ${wanted.length} wanted, ${stock.length} stock (${counts}); ${(html.length / 1e6).toFixed(1)} MB`);
