// Zone book (docs/world/EQ-DUNGEONS.md): a TTRPG-style page per dungeon from a prose file, data/*.yaml and shots.
//   node tools/zonebook.js notes/zonebook/book.js notes/zonebook/shots out.html
// Prose (local, it carries the bible's plot): zones [{id, name, eq, tier, levels, swatch, places, quest, lede, place,
// ways, doors (captions for shots door-<id>-1.jpg, -2.jpg), running, bosses, monsters}], links [{quest, places, note}]. Shots: <place>.jpg (tools/zonebook-shots.sh).
// Monster cards from monsters.yaml (tier, level, attributes, skills, natural weapons, traits); people from npcs.yaml;
// pictures as the bestiary takes them (art.yaml: a PixelLab figure's south rotation, else a creature idle sheet).
const fs = require('fs'), path = require('path');
const repo = path.resolve(__dirname, '..');
require(repo + '/src/data/yaml.js'); const Y = globalThis.BBB.Yaml;
const load = (f) => Y.parse(fs.readFileSync(path.join(repo, 'data', f), 'utf8'));
const [bookFile, shotDir, out] = process.argv.slice(2);
const book = require(path.resolve(bookFile));
const M = load('monsters.yaml'), N = load('npcs.yaml'), Q = load('quests.yaml'), P = load('places.yaml'), A = load('art.yaml');
const art = A.art || A;
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function picture(key) {
  const def = key && art[key]; if (!def) return null;
  if (def.type === 'pixellab') {
    for (const d of ['south', 'south-east', 'south-west', 'east']) {
      const f = path.join(repo, def.dir, 'rotations', d + '.png');
      if (fs.existsSync(f)) return { uri: 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'), sheet: false };
    }
    return null;
  }
  const f = path.join(repo, 'art/characters/creatures', key + '-idle.png');
  return fs.existsSync(f) ? { uri: 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'), sheet: true } : null;
}
const artKey = (sp) => !sp ? null : typeof sp === 'string' ? (sp.startsWith('art:') ? sp.slice(4) : null) : sp.art || null;
const pic = (sp) => { const p = picture(artKey(sp)); return p ? `<div class="pic${p.sheet ? ' sheet' : ''}" style="--src:url('${p.uri}')"></div>` : '<div class="pic none"></div>'; };
const TIER = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];

function monsterCard(id) {
  const m = M[id]; if (!m) return '';
  const at = m.attrs || {};
  const attrs = ['STR', 'CON', 'DEX', 'SPD', 'INT', 'WIL', 'WIS', 'CHA'].map((k) => `<div><b>${k}</b><span>${at[k] ?? '–'}</span></div>`).join('');
  const sk = Object.entries(m.skills || {}).map(([k, v]) => `${k} ${v}`).join(', ');
  const tr = m.traits || {};
  const traits = Object.entries(tr).map(([k, v]) => v === true ? k : k === 'resist' ? 'resists ' + Object.entries(v).map(([d, x]) => `${d} ×${x}`).join(' ') : `${k} ${typeof v === 'object' ? JSON.stringify(v) : v}`).join('; ');
  const where = Object.entries(P).filter(([, p]) => Object.values(p.encounters || {}).some((e) => (e.foes || []).some((f) => f.monster === id))).map(([k]) => (P[k].name || k)).slice(0, 3).join(', ');
  return `<article class="card"><header>${pic(m.sprite)}<div><h4>${esc(m.name)}</h4><p class="kind">Tier ${TIER[m.tier] || '?'} · level ${m.level ?? '?'}${m.faction ? ' · ' + esc(String(m.faction).replace(/_/g, ' ')) : ''}</p></div></header>
<p class="blurb">${esc(m.blurb || '')}</p><div class="attrs">${attrs}</div>
<dl>${sk ? `<dt>Skills</dt><dd>${esc(sk)}</dd>` : ''}${(m.natural || []).length ? `<dt>Natural</dt><dd>${esc(m.natural.join(', '))}</dd>` : ''}${traits ? `<dt>Traits</dt><dd>${esc(traits)}</dd>` : ''}${where ? `<dt>Met in</dt><dd>${esc(where)}</dd>` : ''}</dl></article>`;
}
function npcCard(id) {
  const n = N[id]; if (!n) return '';
  const tops = (n.topics || []).filter((t) => t.label).slice(0, 4).map((t) => `<li>${esc(t.label)}</li>`).join('');
  return `<article class="card npc"><header>${pic(n.sprite)}<div><h4>${esc(n.name)}</h4><p class="kind">${esc(n.title || '')}</p></div></header>
<p class="blurb">${esc(n.look || '')}</p><blockquote>${esc((n.greeting || '').replace(/\{time\}/gi, 'day'))}</blockquote>${tops ? `<p class="kind">Ask about</p><ul>${tops}</ul>` : ''}</article>`;
}
function quest(id) {
  const q = Q[id]; if (!q) return '';
  const st = q.stages.map((s) => `<li>${esc(s.text)}</li>`).join('');
  const r = q.reward || {};
  const rw = [r.xp && `${r.xp} xp`, r.gold && `${r.gold} gold`, r.renown && `renown ${r.renown}`, r.standing && Object.entries(r.standing).map(([f, v]) => `${f.replace(/_/g, ' ')} ${v > 0 ? '+' : ''}${v}`).join(', ')].filter(Boolean).join(' · ');
  return `<div class="quest"><h4>${esc(q.name)}</h4><p>${esc(q.summary)}</p><ol>${st}</ol><p class="kind">Reward: ${esc(rw)}</p></div>`;
}
function shot(place) {
  const f = path.join(shotDir, place + '.jpg');
  if (!fs.existsSync(f)) return '';
  return `<figure><img src="data:image/jpeg;base64,${fs.readFileSync(f).toString('base64')}" alt="${esc(P[place] ? P[place].name : place)} in the game"><figcaption>${esc(P[place] ? P[place].name : place)}: ${esc(P[place] ? P[place].blurb : '')}</figcaption></figure>`;
}
function door(zid, n, cap) {
  const f = path.join(shotDir, `door-${zid}-${n}.jpg`);
  if (!fs.existsSync(f)) return '';
  return `<figure><img src="data:image/jpeg;base64,${fs.readFileSync(f).toString('base64')}" alt="An entrance on the open world"><figcaption>${esc(cap || 'On the open world')}</figcaption></figure>`;
}
const zone = (z, i) => `<section class="zone" id="${z.id}">
<p class="eyebrow">Chapter ${i + 1} · after ${esc(z.eq)}</p><h2>${esc(z.name)}</h2>
<div class="glance"><div><b>Tier</b>${esc(z.tier)}</div><div><b>Levels</b>${esc(z.levels)}</div><div><b>Areas</b>${z.places.length}</div><div class="sw"><b>Palette</b><span>${z.swatch.map((c) => `<i style="background:#${c}" title="#${c}"></i>`).join('')}</span></div></div>
<p class="lede">${esc(z.lede)}</p>
<h3>The place</h3><p>${esc(z.place)}</p>
<div class="shots">${z.places.map(shot).join('')}</div>
<h3>Two ways in</h3><div class="ways">${z.ways.map(([h, t]) => `<div><h4>${esc(h)}</h4><p>${esc(t)}</p></div>`).join('')}</div>
<div class="shots">${[1, 2].map((n) => door(z.id, n, z.doors && z.doors[n - 1])).join('')}</div>
<h3>The quest</h3>${quest(z.quest)}
<h3>Running it</h3><dl class="run">${z.running.map(([h, t]) => `<dt>${esc(h)}</dt><dd>${esc(t)}</dd>`).join('')}</dl>
<h3>Who you meet</h3><div class="cards">${(z.bosses || []).map(npcCard).join('')}${z.monsters.map(monsterCard).join('')}</div>
</section>`;
const links = book.links.map((l) => `<div class="link"><p class="eyebrow">${l.places.map(esc).join(' → ')}</p>${quest(l.quest)}<p>${esc(l.note)}</p></div>`).join('');
const css = fs.readFileSync(path.join(repo, 'tools/zonebook.css'), 'utf8');
const html = `<title>${esc(book.title)}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya:ital,wght@0,400;0,700;1,400&family=Alegreya+SC:wght@500;700&family=Alegreya+Sans:wght@400;700&display=swap">
<style>${css}</style>
<div class="page"><header class="top"><p class="eyebrow">A zone book · Bold Brave Beaten</p><h1>${esc(book.title)}</h1><p class="lede">${esc(book.intro)}</p>
<nav>${book.zones.map((z, i) => `<a href="#${z.id}">${i + 1}. ${esc(z.name)}</a>`).join('')}<a href="#links">Linking narratives</a></nav></header>
${book.zones.map(zone).join('')}
<section class="zone" id="links"><p class="eyebrow">Between the doors</p><h2>Linking narratives</h2>${links}</section></div>`;
fs.writeFileSync(out, html);
console.log(out, Math.round(html.length / 1024) + ' KB');
