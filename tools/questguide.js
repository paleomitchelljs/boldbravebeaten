#!/usr/bin/env node
// The dialogue and quest guide: every quest traced through its flags to the people, places, fights and items it uses,
// how the quests link, and every NPC's full dialogue, written as one LaTeX book from the content.
//   node tools/questguide.js [out.tex]     (default notes/questguide/guide.tex; build with lualatex)
// Content only: no story is written here. notes/ is git-ignored (the book spells out the plot).
'use strict';
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(repo, 'notes/questguide/guide.tex'));
process.chdir(repo + '/tests');
require(repo + '/tests/load.js');
process.chdir(repo);
const G = globalThis.BBB;
const W = G.Content.world;
const Q = W.quests, N = W.npcs, P = W.places, GOODS = (W.items && W.items.goods) || {}, TABLES = (W.items && W.items.tables) || {};
const MON = G.Enemies.MONSTERS, TPL = G.Enemies.TEMPLATES || {};
const FACTIONS = W.factions || {};

// ---- LaTeX -----------------------------------------------------------------------------------------------------------
const tex = (s) => String(s == null ? '' : s)
  .replace(/\\/g, '\\textbackslash{}').replace(/([{}$&#%_])/g, '\\$1').replace(/\^/g, '\\textasciicircum{}').replace(/~/g, '\\textasciitilde{}')
  .replace(/"([^"]*)"/g, '\\textquotedblleft{}$1\\textquotedblright{}');
const lbl = (kind, id) => `${kind}:${String(id).replace(/[^A-Za-z0-9]/g, (c) => 'x' + c.codePointAt(0).toString(16))}`;
const ref = (kind, id, text) => `\\hyperref[${lbl(kind, id)}]{${tex(text)}}`;
const LQ = '\\textquotedblleft{}';
const code = (s) => `\\texttt{${tex(s)}}`;

// ---- Names -----------------------------------------------------------------------------------------------------------
const placeName = (id) => (P[id] ? P[id].name || id : id);
const npcName = (id) => (N[id] ? N[id].name : id);
const goodName = (id) => (GOODS[id] ? GOODS[id].name : id);
const factionName = (id) => (FACTIONS[id] && FACTIONS[id].name) || id;
const questName = (id) => (Q[id] ? Q[id].name : id);
const monName = (f) => (f.monster ? (MON[f.monster] ? MON[f.monster].name : f.monster) : f.template ? (TPL[f.template] ? TPL[f.template].name || f.template : f.template) : '?') + (f.n > 1 ? ` ×${f.n}` : '');
const placeRef = (id) => (P[id] ? ref('place', id, placeName(id)) : tex(id));
const npcRef = (id) => (N[id] ? ref('npc', id, npcName(id)) : tex(id));
const questRef = (id) => (Q[id] ? ref('quest', id, questName(id)) : tex(id));
// A place in the open world: its region cell, and the town or site it lies in.
const where = (id) => { const p = P[id]; if (!p) return ''; if (p.world) return `open world, cell ${p.world.join(',')}`; if (p.kind === 'town' && p.at) return `town, in ${placeName(p.at.place)}`; return p.kind || ''; };

// ---- Conditions in words ---------------------------------------------------------------------------------------------
function cond(c) {
  if (!c) return '';
  if (Array.isArray(c)) return c.map(cond).join('; and ');
  const parts = [];
  for (const [k, v] of Object.entries(c)) {
    const list = (x) => (Array.isArray(x) ? x : [x]);
    switch (k) {
      case 'flag': parts.push(list(v).map((f) => flagRef(f)).join(' and ')); break;
      case 'noflag': parts.push('not ' + list(v).map((f) => flagRef(f)).join(', not ')); break;
      case 'item': parts.push(`carrying ${tex(goodName(v))}`); break;
      case 'gold': parts.push(`${v} gold`); break;
      case 'quest': { const [q, s] = String(v).split(':'); parts.push(s == null ? `${questRef(q)} taken` : `${questRef(q)} at stage ${s}`); break; }
      case 'standing': parts.push(`${tex(factionName(v.faction))} standing ${v.min != null ? '$\\geq$ ' + v.min : ''}${v.max != null ? ' $\\leq$ ' + v.max : ''}`); break;
      case 'any': parts.push('any of: ' + v.map(cond).join(' / ')); break;
      case 'all': parts.push(v.map(cond).join(', ')); break;
      case 'not': parts.push('not (' + cond(v) + ')'); break;
      default: parts.push(`${tex(k)} ${tex(typeof v === 'object' ? JSON.stringify(v) : v)}`);
    }
  }
  return parts.join(', ');
}
const flagRef = (f) => ref('flag', f, f);

// ---- Indexes ---------------------------------------------------------------------------------------------------------
const flagSet = {}, flagRead = {};
const addTo = (m, f, x) => { if (typeof f === 'string') (m[f] = m[f] || []).push(x); };
const condFlags = (c, acc = []) => {
  if (!c || typeof c !== 'object') return acc;
  if (Array.isArray(c)) { c.forEach((x) => condFlags(x, acc)); return acc; }
  for (const [k, v] of Object.entries(c)) {
    if (k === 'flag' || k === 'noflag') (Array.isArray(v) ? v : [v]).forEach((f) => acc.push(f));
    else if (typeof v === 'object') condFlags(v, acc);
  }
  return acc;
};
const condQuests = (c, acc = []) => {
  if (!c || typeof c !== 'object') return acc;
  if (Array.isArray(c)) { c.forEach((x) => condQuests(x, acc)); return acc; }
  for (const [k, v] of Object.entries(c)) { if (k === 'quest') acc.push(String(v).split(':')[0]); else if (typeof v === 'object') condQuests(v, acc); }
  return acc;
};

// Where each NPC is met.
const npcAt = {};
const meet = (id, x) => { (npcAt[id] = npcAt[id] || []).push(x); };
for (const [pid, p] of Object.entries(P)) {
  for (const l of p.locations || []) for (const n of l.npcs || []) meet(n, { place: pid, how: `in ${l.name}` });
  for (const [k, d] of Object.entries(p.legend || {})) if (d.kind === 'npc' && d.npc) meet(d.npc, { place: pid, how: d.label || '' });
  for (const [eid, e] of Object.entries(p.encounters || {})) if (e.parley) meet(e.parley, { place: pid, how: `speaks for the ${eid} encounter`, enc: eid });
}

// Every thing in the content that sets or reads a flag: topics, legend entries, encounters, quests.
const things = [];   // {type, id, npc, topic, place, key, def, enc}
for (const [nid, n] of Object.entries(N)) (n.topics || []).forEach((t) => {
  const th = { type: 'topic', npc: nid, topic: t };
  things.push(th);
  (t.sets || []).forEach((f) => addTo(flagSet, f, th));
  if (t.gives && t.gives.flag) addTo(flagSet, t.gives.flag, th);
  condFlags(t.requires).forEach((f) => addTo(flagRead, f, th));
  condFlags(t.hide).forEach((f) => addTo(flagRead, f, th));
});
for (const [pid, p] of Object.entries(P)) {
  for (const [k, d] of Object.entries(p.legend || {})) {
    const th = { type: 'legend', place: pid, key: k, def: d };
    things.push(th);
    (d.sets || []).forEach((f) => addTo(flagSet, f, th));
    for (const c of [d.opensWhen, d.requires, d.when, d.reveal]) condFlags(c).forEach((f) => addTo(flagRead, f, th));
    (d.alt || []).forEach((a) => condFlags(a.requires).forEach((f) => addTo(flagRead, f, th)));
  }
  for (const [eid, e] of Object.entries(p.encounters || {})) {
    const th = { type: 'enc', place: pid, enc: eid, def: e };
    things.push(th);
    (e.flags || []).forEach((f) => addTo(flagSet, f, th));
    (e.peaceFlags || []).forEach((f) => { addTo(flagRead, f, th); addTo(flagSet, f, { type: 'peace', place: pid, enc: eid, def: e }); });
  }
}
// Goods that set flags when read or taken (a contract, a letter), and where each good comes from.
const goodFrom = {};
const goodPlaces = {};
const from = (g, s, pid) => { (goodFrom[g] = goodFrom[g] || new Set()).add(s); if (pid) (goodPlaces[g] = goodPlaces[g] || new Set()).add(pid); };
for (const [pid, p] of Object.entries(P)) {
  for (const d of Object.values(p.legend || {})) {
    if (d.kind === 'pickup') from(d.good, `lies in ${placeRef(pid)}`, pid);
    if (d.kind === 'chest') for (const e of TABLES[d.loot] || []) if (e.good) from(e.good, `${tex(d.label || 'a chest')} in ${placeRef(pid)}`, pid);
  }
  for (const [eid, e] of Object.entries(p.encounters || {})) if (e.loot) for (const x of TABLES[e.loot] || []) if (x.good) from(x.good, `the ${tex(eid)} fight's loot in ${placeRef(pid)}`, pid);
}
for (const [nid, n] of Object.entries(N)) for (const t of n.topics || []) if (t.gives && t.gives.good) from(t.gives.good, `given by ${npcRef(nid)}`);
for (const [gid, g] of Object.entries(GOODS)) for (const f of [...(g.sets || []), ...(g.flags || [])]) addTo(flagSet, f, { type: 'good', good: gid });
for (const [qid, q] of Object.entries(Q)) (q.stages || []).forEach((s, i) => condFlags(s.done_when).forEach((f) => addTo(flagRead, f, { type: 'stage', quest: qid, i })));
for (const f of (W.start && W.start.flags) || []) addTo(flagSet, f, { type: 'start' });

const thingPlaces = (th) => (th.type === 'topic' ? (npcAt[th.npc] || []).map((m) => m.place) : th.type === 'good' ? [...(goodPlaces[th.good] || [])] : th.place ? [th.place] : []);
const thingText = (th) => {
  switch (th.type) {
    case 'topic': return `${npcRef(th.npc)}: ${LQ}${tex(th.topic.label)}''`;
    case 'legend': return `${placeRef(th.place)}: ${tex(th.def.label || th.def.kind)} (${tex(th.def.kind)})`;
    case 'enc': return `${placeRef(th.place)}: the ${tex(th.enc)} fight${th.def.peaceFlags ? '' : ''}`;
    case 'stage': return `${questRef(th.quest)}, stage ${th.i + 1}`;
    case 'start': return 'the start of the game';
    case 'peace': return `${placeRef(th.place)}: the ${tex(th.enc)} fight ended without blood`;
    case 'good': return `${tex(goodName(th.good))}${goodFrom[th.good] ? ' (' + [...goodFrom[th.good]].join('; ') + ')' : ''}`;
    default: return '';
  }
};

// The quest starters: topics and legend entries with `starts`.
const starters = {};
for (const th of things) {
  const s = th.type === 'topic' ? th.topic.starts : th.def && th.def.starts;
  if (s && typeof s === 'string') (starters[s] = starters[s] || []).push(th);
}

// ---- A quest's reach: its flags, the things that set them, what those need, to three steps --------------------------------
function reach(qid) {
  const q = Q[qid];
  const own = new Set(), need = new Set(), thingsIn = new Set(), quests = new Set();
  (q.stages || []).forEach((s) => { condFlags(s.done_when).forEach((f) => own.add(f)); condQuests(s.done_when).forEach((x) => quests.add(x)); });
  let frontier = [...own];
  for (const st of starters[qid] || []) { thingsIn.add(st); const c = st.type === 'topic' ? st.topic.requires : st.def.requires; condFlags(c).forEach((f) => { need.add(f); frontier.push(f); }); condQuests(c).forEach((x) => quests.add(x)); }
  const seenF = new Set();
  for (let depth = 0; depth < 3 && frontier.length; depth++) {
    const next = [];
    for (const f of frontier) {
      if (seenF.has(f)) continue; seenF.add(f);
      for (const th of flagSet[f] || []) {
        if (th.type === 'start') continue;
        thingsIn.add(th);
        const c = th.type === 'topic' ? th.topic.requires : th.def && (th.def.requires || th.def.opensWhen);
        condFlags(c).forEach((g) => { if (!own.has(g)) { need.add(g); next.push(g); } });
        condQuests(c).forEach((x) => quests.add(x));
      }
    }
    frontier = next;
  }
  const npcs = new Set([q.giver].filter(Boolean)), places = new Set();
  for (const th of thingsIn) { if (th.type === 'topic') npcs.add(th.npc); thingPlaces(th).forEach((p) => places.add(p)); }
  for (const n of npcs) (npcAt[n] || []).forEach((m) => places.add(m.place));
  quests.delete(qid);
  return { own, need, things: thingsIn, npcs, places, quests };
}
const R = Object.fromEntries(Object.keys(Q).map((id) => [id, reach(id)]));

// Links: B needs what A achieves; B's conditions name A; exclusive; shared people.
const links = [];
for (const a of Object.keys(Q)) for (const b of Object.keys(Q)) {
  if (a === b) continue;
  const why = [];
  const shared = [...R[a].own].filter((f) => R[b].need.has(f) || (R[b].own.has(f) && false));
  if (shared.length) why.push(`needs ${shared.map(flagRef).join(', ')} from it`);
  if (R[b].quests.has(a)) why.push('its conditions name it');
  if ((Q[b].exclusive || []).includes(a)) why.push('exclusive: taking one closes the other');
  if (why.length) links.push({ from: a, to: b, why, kind: shared.length || R[b].quests.has(a) ? 'leads' : 'excl' });
}
const sharedPeople = [];
const ids = Object.keys(Q);
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const ppl = [...R[ids[i]].npcs].filter((n) => R[ids[j]].npcs.has(n));
  const pl = [...R[ids[i]].places].filter((p) => R[ids[j]].places.has(p) && !(P[p] && P[p].world));
  if (ppl.length || pl.length) sharedPeople.push({ a: ids[i], b: ids[j], ppl, pl });
}

// ---- The map of places: stairs, town doors, open-world neighbours -------------------------------------------------------
const adj = {};
const edge = (a, b, how) => { if (!P[a] || !P[b] || a === b) return; (adj[a] = adj[a] || []).push({ to: b, how }); };
const cellOf = {};
for (const [pid, p] of Object.entries(P)) {
  if (p.world) cellOf[p.world.join(',')] = pid;
  for (const d of Object.values(p.legend || {})) {
    if ((d.kind === 'stairs' || d.kind === 'drop') && d.to) { edge(pid, d.to, d.label || 'a way'); if (d.kind === 'stairs') edge(d.to, pid, 'back'); }
    if (d.kind === 'enter' && d.town) { edge(pid, d.town, d.label || 'a door'); edge(d.town, pid, 'out'); }
  }
  for (const x of p.exits || []) edge(pid, x.to, x.label || 'a way');
  if (p.kind === 'town' && p.at) { edge(p.at.place, pid, 'into town'); edge(pid, p.at.place, 'out'); }
}
for (const [pid, p] of Object.entries(P)) if (p.world) {
  const [c, r] = p.world;
  for (const [dc, dr, dir] of [[1, 0, 'east'], [-1, 0, 'west'], [0, 1, 'south'], [0, -1, 'north']]) { const o = cellOf[`${c + dc},${r + dr}`]; if (o) edge(pid, o, dir); }
}
function route(from, to) {
  if (!from || !to || from === to) return [from];
  const prev = { [from]: null }, q = [from];
  while (q.length) { const x = q.shift(); if (x === to) break; for (const e of adj[x] || []) if (!(e.to in prev)) { prev[e.to] = x; q.push(e.to); } }
  if (!(to in prev)) return null;
  const path = []; for (let x = to; x != null; x = prev[x]) path.unshift(x);
  return path;
}

// ---- Writers ---------------------------------------------------------------------------------------------------------
const L = [];
const w = (s = '') => L.push(s);

function topicEffects(t) {
  const e = [];
  if (t.requires) e.push(`needs ${cond(t.requires)}`);
  if (t.hide) e.push(`hidden when ${cond(t.hide)}`);
  if (t.need != null) e.push(`trust ${t.need}`);
  if (t.once) e.push('once');
  if (t.lie) e.push('\\textbf{a lie}');
  if (t.starts) e.push(`starts ${questRef(t.starts)}`);
  if (t.sets && t.sets.length) e.push(`sets ${t.sets.map(flagRef).join(', ')}`);
  if (t.gives) e.push(`gives ${t.gives.good ? tex(goodName(t.gives.good)) : ''}${t.gives.gold ? t.gives.gold + ' gold' : ''}${t.gives.flag ? flagRef(t.gives.flag) : ''}`);
  if (t.takes) e.push(`takes ${tex(goodName(t.takes))}`);
  if (t.takes_gold) e.push(`costs ${t.takes_gold} gold`);
  if (t.standing) e.push('standing ' + Object.entries(t.standing).map(([f, d]) => `${tex(factionName(f))} ${d > 0 ? '+' : ''}${d}`).join(', '));
  return e.join('; ');
}
function npcBlock(id, opts = {}) {
  const n = N[id]; if (!n) return;
  w(`\\${opts.level || 'subsection'}*{${tex(n.name)}${n.title ? ', ' + tex(n.title) : ''}}\\label{${lbl('npc', id)}}`);
  const at = (npcAt[id] || []).map((m) => `${placeRef(m.place)}${m.how ? ' (' + tex(m.how) + ')' : ''}`);
  w(`\\begin{description}[leftmargin=2.2cm,style=nextline,itemsep=0pt]`);
  if (at.length) w(`\\item[Found] ${at.join('; ')}`);
  if (n.faction) w(`\\item[Faction] ${tex(factionName(n.faction))}`);
  if (n.look) w(`\\item[Look] ${tex(n.look)}`);
  if (n.interests || n.temperament) w(`\\item[Manner] ${tex([...(n.temperament || []), ...(n.interests || [])].join(', '))}; disposition ${n.disposition ?? '?'}, willingness ${n.willingness ?? '?'}, courage ${n.courage ?? '?'}, patience ${n.patience ?? '?'}`);
  if (n.greeting) w(`\\item[Greeting] \\emph{${tex(n.greeting.replace(/\{time\}/gi, 'day'))}}`);
  w(`\\end{description}`);
  for (const t of n.topics || []) {
    w(`\\begin{topic}{${tex(t.label)}}{${tex(t.kind || '')}}`);
    const eff = topicEffects(t); if (eff) w(`{\\small\\color{gray}${eff}}\\par`);
    w(tex(t.text));
    w(`\\end{topic}`);
  }
}
function encBlock(pid, eid, e) {
  const foes = (e.foes || []).map(monName).join(', ');
  const bits = [];
  if (e.docile) bits.push('docile until provoked');
  if (e.asleep) bits.push('asleep');
  if (e.parley) bits.push(`talk: ${npcRef(e.parley)}`);
  if (e.peaceFlags) bits.push(`stands down for ${e.peaceFlags.map(flagRef).join(', ')}`);
  if (e.flags) bits.push(`beating it sets ${e.flags.map(flagRef).join(', ')}`);
  if (e.loot) bits.push(`loot ${code(e.loot)}`);
  w(`\\item[${tex(eid)}] ${tex(foes)}. \\emph{${tex(e.text || '')}}${bits.length ? ' {\\small\\color{gray}(' + bits.join('; ') + ')}' : ''}`);
}
function tableText(id) { const t = TABLES[id]; if (!t) return tex(id); return t.map((e) => tex(e.good ? goodName(e.good) : e.name || Object.entries(e).filter(([k]) => !['w', 'weight', 'n'].includes(k)).map(([k, v]) => `${k} ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' '))).join(', '); }
function legendLine(pid, k, d) {
  const lab = tex(d.label || d.kind);
  switch (d.kind) {
    case 'read': return `\\item[Writing] ${lab}: \\emph{${tex(d.text)}}`;
    case 'look': return `\\item[Sight] ${lab}: \\emph{${tex(d.text)}}`;
    case 'event': return `\\item[Event] ${lab}${d.when ? ' (' + cond(d.when) + ')' : ''}: \\emph{${tex(d.text)}}`;
    case 'act': return `\\item[Choice] ${lab}: ${LQ}${tex(d.act)}'' -- \\emph{${tex(d.text)}}${d.sets ? ' (sets ' + d.sets.map(flagRef).join(', ') + ')' : ''}`;
    case 'locked': return `\\item[Locked] ${lab}${d.key ? ', key: ' + tex(goodName(d.key)) : ''}${d.tn ? ', pick TN ' + d.tn : ''}${d.forceTn ? ', force TN ' + d.forceTn : ''}${d.opensWhen ? ', opens when ' + cond(d.opensWhen) : ''}${(d.alt || []).map((a) => `; or ${LQ}${tex(a.label)}'' (${cond(a.requires)})`).join('')}${d.text ? ': \\emph{' + tex(d.text) + '}' : ''}`;
    case 'chest': return `\\item[Chest] ${lab}${d.tn ? ' (lock TN ' + d.tn + ')' : ''}: ${tableText(d.loot)}${d.sets ? '; sets ' + d.sets.map(flagRef).join(', ') : ''}`;
    case 'pickup': return `\\item[Item] ${tex(goodName(d.good))}${d.text ? ': \\emph{' + tex(d.text) + '}' : ''}`;
    case 'npc': return d.npc ? `\\item[Person] ${npcRef(d.npc)}${d.label ? ' -- ' + lab : ''}` : `\\item[Service] ${lab}`;
    case 'trap': return `\\item[Trap] ${lab}${d.text ? ': \\emph{' + tex(d.text) + '}' : ''}`;
    case 'shrine': return `\\item[Shrine] ${lab}${d.text ? ': \\emph{' + tex(d.text) + '}' : ''}`;
    default: return null;
  }
}
function placeBlock(pid, opts = {}) {
  const p = P[pid]; if (!p) return;
  w(`\\${opts.level || 'subsection'}*{${tex(p.name || pid)}}\\label{${lbl('place', pid)}}`);
  w(`{\\small\\color{gray}${code(pid)}; ${tex(where(pid))}${p.level ? '; level ' + p.level : ''}${p.people ? '; ' + tex(p.people) : ''}}\\par`);
  if (p.blurb) w(`\\emph{${tex(p.blurb)}}\\par`);
  const ways = (adj[pid] || []).filter((e) => !(P[pid].world && P[e.to] && P[e.to].world));
  if (ways.length) w(`\\textbf{Ways:} ${[...new Map(ways.map((e) => [e.to, e])).values()].map((e) => `${placeRef(e.to)} (${tex(e.how)})`).join('; ')}.\\par`);
  for (const l of p.locations || []) w(`\\textbf{${tex(l.name)}:} ${tex(l.blurb || '')} ${(l.npcs || []).length ? 'People: ' + l.npcs.map(npcRef).join(', ') + '.' : ''}\\par`);
  const lines = Object.entries(p.legend || {}).map(([k, d]) => legendLine(pid, k, d)).filter(Boolean);
  const encs = Object.entries(p.encounters || {});
  if (encs.length) { w('\\textbf{Fights and meetings:}'); w('\\begin{description}[itemsep=0pt,font=\\normalfont\\itshape]'); for (const [eid, e] of encs) encBlock(pid, eid, e); w('\\end{description}'); }
  if (lines.length) { w('\\begin{description}[itemsep=0pt]'); lines.forEach((x) => w(x)); w('\\end{description}'); }
}

// ---- The book --------------------------------------------------------------------------------------------------------
w(String.raw`\documentclass[10pt,openany]{book}
\usepackage[a4paper,margin=2cm]{geometry}
\usepackage{fontspec}
\usepackage{xcolor}
\usepackage{enumitem}
\usepackage{longtable,booktabs,array}
\usepackage{tikz}
\usetikzlibrary{arrows.meta}
\usepackage[hidelinks]{hyperref}
\setlength{\parindent}{0pt}\setlength{\parskip}{4pt}
\newenvironment{topic}[2]{\par\smallskip\noindent\textbf{#1}\hfill{\small\color{gray}#2}\par\nopagebreak\leftskip=1.2em}{\par\leftskip=0pt}
\title{Dialogue and Quest Guide}
\author{Generated from the game data by \texttt{tools/questguide.js}}
\date{` + new Date().toISOString().slice(0, 10) + String.raw`}
\begin{document}
\maketitle
\tableofcontents`);

w('\\chapter{How to read this guide}');
w(tex('Every fact here comes from the game data (data/quests.yaml, npcs.yaml, places.yaml, outdoors.yaml, items.yaml). A quest moves on when a stage\'s condition holds; conditions are mostly flags, and flags are set by what people say (dialogue topics), by things in places (writing, sights, choices, locks, chests) and by fights won. For each quest the guide follows its flags back to whatever sets them, and from there to what that needs in turn, three steps deep. That gives the quest\'s people, places, items and fights.'));
w(tex('Dialogue topics show the line the party asks, the kind of topic, the trust it needs, any condition, what it does (flags, quests, items, standing), and the full reply. A topic marked a lie is a lie told by that person.'));
w(tex('Journeys are the shortest way through the game\'s connections: stairs, doors, town gates and the open world\'s neighbouring cells. They show the order of places; the open world crossings are named by direction.'));

// Overview.
w('\\chapter{Overview}');
w('\\section{All quests}');
w('\\begin{longtable}{>{\\raggedright}p{3.4cm}>{\\raggedright}p{3cm}>{\\raggedright}p{3.2cm}c>{\\raggedright\\arraybackslash}p{4.2cm}}\\toprule');
w('Quest & Giver & Where & Stages & Reward\\\\\\midrule\\endhead');
for (const [id, q] of Object.entries(Q)) {
  const gp = (npcAt[q.giver] || [])[0];
  const rw = q.reward || {};
  const rtext = [rw.gold ? rw.gold + ' gold' : '', rw.xp ? rw.xp + ' xp' : '', rw.renown ? 'renown ' + rw.renown : '', ...Object.entries(rw.standing || {}).map(([f, d]) => `${factionName(f)} ${d > 0 ? '+' : ''}${d}`), ...(rw.items || rw.goods || []).map((g) => goodName(g.good || g))].filter(Boolean).join(', ');
  w(`${questRef(id)} & ${npcRef(q.giver)} & ${gp ? placeRef(gp.place) : ''} & ${(q.stages || []).length} & ${tex(rtext)}\\\\`);
}
w('\\bottomrule\\end{longtable}');

w('\\section{How the quests link}');
w(tex('An arrow from A to B: B needs a flag that A\'s stages set, or B\'s conditions name A. Dashed: the two are exclusive. Quests with no link stand alone.'));
const linked = [...new Set(links.flatMap((l) => [l.from, l.to]))];
if (linked.length) {
  w('\\begin{center}\\begin{tikzpicture}[every node/.style={font=\\scriptsize,align=center,text width=2.4cm}]');
  linked.forEach((id, i) => { const a = 90 - (360 * i) / linked.length; w(`\\node (${lbl('n', id).replace(/[:]/g, '')}) at (${a}:${Math.max(4.2, linked.length * 0.45).toFixed(1)}cm) {${tex(questName(id))}};`); });
  for (const l of links) w(`\\draw[${l.kind === 'excl' ? 'dashed,<->' : '-{Stealth}'},gray] (${lbl('n', l.from).replace(/[:]/g, '')}) -- (${lbl('n', l.to).replace(/[:]/g, '')});`);
  w('\\end{tikzpicture}\\end{center}');
}
w('\\begin{description}[itemsep=0pt]');
for (const l of links) w(`\\item[${tex(questName(l.from))} $\\to$ ${tex(questName(l.to))}] ${l.why.join('; ')}.`);
if (!links.length) w('\\item[None] No quest needs another\'s flags.');
w('\\end{description}');
const alone = Object.keys(Q).filter((id) => !linked.includes(id));
if (alone.length) w(`\\textbf{Standing alone:} ${alone.map(questRef).join(', ')}.`);
w('\\subsection*{Shared people and places}');
w(tex('Quests that use the same people or the same dungeons and towns (open-world cells left out). These can be done on one trip, and one quest\'s choices can change the other\'s people.'));
w('\\begin{description}[itemsep=0pt]');
for (const s of sharedPeople) w(`\\item[${tex(questName(s.a))} \\& ${tex(questName(s.b))}] ${[s.ppl.length ? 'people: ' + s.ppl.map(npcRef).join(', ') : '', s.pl.length ? 'places: ' + s.pl.map(placeRef).join(', ') : ''].filter(Boolean).join('; ')}.`);
w('\\end{description}');

// Quests.
w('\\chapter{The quests}');
for (const [id, q] of Object.entries(Q)) {
  const r = R[id];
  w(`\\section{${tex(q.name)}}\\label{${lbl('quest', id)}}`);
  w(`{\\small\\color{gray}${code(id)}${q.faction ? '; for ' + tex(factionName(q.faction)) : ''}; giver ${npcRef(q.giver)}}\\par`);
  if (q.summary) w(`\\emph{${tex(q.summary)}}\\par`);
  if (q.exclusive) w(`\\textbf{Exclusive with:} ${q.exclusive.map(questRef).join(', ')}.\\par`);

  w('\\subsection*{How it starts}');
  const st = starters[id] || [];
  if (!st.length) w(tex('No topic or object starts it in the data (it may be given in code or not yet wired).'));
  for (const th of st) {
    if (th.type === 'topic') { w(`${npcRef(th.npc)}, asked ${LQ}${tex(th.topic.label)}''${th.topic.requires ? ' (needs ' + cond(th.topic.requires) + ')' : ''}${th.topic.need != null ? ', trust ' + th.topic.need : ''}:`); w(`\\begin{quote}\\emph{${tex(th.topic.text)}}\\end{quote}`); }
    else w(`${placeRef(th.place)}: ${tex(th.def.label || th.def.kind)}. \\emph{${tex(th.def.text || '')}}\\par`);
  }

  w('\\subsection*{Stages}');
  w('\\begin{enumerate}[itemsep=2pt]');
  (q.stages || []).forEach((s) => {
    w(`\\item ${tex(s.text)}\\\\{\\small Done when: ${cond(s.done_when)}.}`);
    for (const f of condFlags(s.done_when)) {
      const by = (flagSet[f] || []).filter((x) => x.type !== 'start');
      if (by.length) w(`{\\small\\color{gray}${flagRef(f)} is set by: ${by.map(thingText).join('; ')}.}\\par`);
      else w(`{\\small\\color{red}${flagRef(f)} is set by nothing in the data.}\\par`);
    }
  });
  w('\\end{enumerate}');
  const setBy = (f) => { const by = (flagSet[f] || []).filter((x) => x.type !== 'start'); return by.length ? by.map(thingText).join('; ') : (flagSet[f] || []).length ? 'set from the start' : 'nothing sets it'; };
  if (r.need.size) w(`\\textbf{Needed along the way:} ${[...r.need].map((f) => `${flagRef(f)} (${setBy(f)})`).join('; ')}.\\par`);
  if (r.quests.size) w(`\\textbf{Other quests in its conditions:} ${[...r.quests].map(questRef).join(', ')}.\\par`);

  // Journey.
  w('\\subsection*{The journey}');
  const home = ((npcAt[q.giver] || [])[0] || {}).place;
  const stops = [...r.places].filter((p) => p !== home);
  if (home) w(`The giver is met at ${placeRef(home)}${(npcAt[q.giver] || [])[0].how ? ' (' + tex(npcAt[q.giver][0].how) + ')' : ''}.`);
  w('\\begin{itemize}[itemsep=1pt]');
  for (const p of stops) {
    const rt = route(home, p);
    w(`\\item ${placeRef(p)}: ${rt ? rt.map((x) => tex(placeName(x))).join(' $\\to$ ') : tex('no connection found from the giver\'s place')}${rt ? ` (${rt.length - 1} step${rt.length === 2 ? '' : 's'})` : ''}.`);
  }
  if (!stops.length) w('\\item Everything happens where the giver is.');
  w('\\end{itemize}');

  // Encounters in the quest's places that bear on it.
  w('\\subsection*{Fights and meetings}');
  const encs = [];
  for (const p of r.places) if (!P[p] || !P[p].world || [...r.things].some((t) => t.place === p)) for (const [eid, e] of Object.entries((P[p] || {}).encounters || {})) encs.push([p, eid, e]);
  if (!encs.length) w(tex('None in its places.'));
  else {
    let cur = null;
    w('\\begin{description}[itemsep=0pt,font=\\normalfont\\itshape]');
    for (const [p, eid, e] of encs) { if (p !== cur) { w(`\\item[\\normalfont\\bfseries ${tex(placeName(p))}]`); cur = p; } encBlock(p, eid, e); }
    w('\\end{description}');
  }

  // Items.
  w('\\subsection*{Items}');
  const items = [];
  for (const th of r.things) {
    if (th.type === 'topic') { if (th.topic.gives && th.topic.gives.good) items.push(`${tex(goodName(th.topic.gives.good))}: given by ${npcRef(th.npc)} (${LQ}${tex(th.topic.label)}'')`); if (th.topic.takes) items.push(`${tex(goodName(th.topic.takes))}: taken by ${npcRef(th.npc)} (${LQ}${tex(th.topic.label)}'')`); for (const g of condRequiresItems(th.topic.requires)) items.push(`${tex(goodName(g))}: needed to ask ${npcRef(th.npc)} ${LQ}${tex(th.topic.label)}''`); }
    if (th.type === 'legend' && th.def.key) items.push(`${tex(goodName(th.def.key))}: opens ${tex(th.def.label)} in ${placeRef(th.place)}`);
  }
  for (const p of r.places) if (!P[p] || !P[p].world) for (const d of Object.values((P[p] || {}).legend || {})) {
    if (d.kind === 'pickup') items.push(`${tex(goodName(d.good))}: lying in ${placeRef(p)}${d.text ? ' (\\emph{' + tex(d.text) + '})' : ''}`);
    if (d.kind === 'locked' && d.key) items.push(`${tex(goodName(d.key))}: opens ${tex(d.label)} in ${placeRef(p)}`);
    if (d.kind === 'chest') items.push(`${tex(d.label || 'A chest')} in ${placeRef(p)}: ${tableText(d.loot)}`);
  }
  const rw = q.reward || {};
  for (const g of rw.items || rw.goods || []) items.push(`${tex(goodName(g.good || g))}: the reward`);
  if (!items.length) w(tex('None that the quest needs.'));
  else { w('\\begin{itemize}[itemsep=0pt]'); [...new Set(items)].forEach((x) => w('\\item ' + x)); w('\\end{itemize}'); }
  for (const g of new Set(items.map((x) => x))) void g;
  const goodIds = new Set();
  for (const th of r.things) { if (th.type === 'topic') { if (th.topic.gives && th.topic.gives.good) goodIds.add(th.topic.gives.good); if (th.topic.takes) goodIds.add(th.topic.takes); } }
  for (const g of goodIds) if (GOODS[g] && GOODS[g].blurb) w(`{\\small ${tex(goodName(g))}: \\emph{${tex(GOODS[g].blurb)}}}\\par`);

  // Reward.
  w('\\subsection*{Reward}');
  w(tex([rw.gold ? rw.gold + ' gold' : '', rw.xp ? rw.xp + ' experience' : '', rw.renown ? 'renown ' + rw.renown : '', ...Object.entries(rw.standing || {}).map(([f, d]) => `${factionName(f)} ${d > 0 ? '+' : ''}${d}`)].filter(Boolean).join(', ') || 'None listed.'));

  // People: the dialogue that bears on it (the full sheets are in the NPC chapter).
  w('\\subsection*{People and their lines for this quest}');
  for (const n of r.npcs) {
    const ts = (N[n] && N[n].topics || []).filter((t) => [...r.things].some((th) => th.type === 'topic' && th.npc === n && th.topic === t));
    w(`\\paragraph{${npcRef(n)}}${N[n] && N[n].title ? ' ' + tex(N[n].title) + '.' : ''}${(npcAt[n] || []).length ? ' At ' + npcAt[n].map((m) => placeRef(m.place)).join(', ') + '.' : ''}`);
    for (const t of ts) { w(`\\begin{topic}{${tex(t.label)}}{${tex(t.kind || '')}}`); const e = topicEffects(t); if (e) w(`{\\small\\color{gray}${e}}\\par`); w(tex(t.text)); w('\\end{topic}'); }
    if (!ts.length) w(tex('(The quest\'s giver or a person met on the way; full dialogue in the people chapter.)'));
  }

  // What the places show along the way.
  const words = [...r.things].filter((th) => th.type === 'legend');
  if (words.length) {
    w('\\subsection*{Things found along the way}');
    w('\\begin{description}[itemsep=0pt]');
    for (const th of words) { const x = legendLine(th.place, th.key, th.def); if (x) w(x.replace(/^\\item\[([^\]]*)\]/, `\\item[$1, ${tex(placeName(th.place))}]`)); }
    w('\\end{description}');
  }
}
function condRequiresItems(c, acc = []) { if (!c || typeof c !== 'object') return acc; if (Array.isArray(c)) { c.forEach((x) => condRequiresItems(x, acc)); return acc; } for (const [k, v] of Object.entries(c)) { if (k === 'item') acc.push(v); else if (typeof v === 'object') condRequiresItems(v, acc); } return acc; }

// People.
w('\\chapter{People: all dialogue}');
w(tex('Every person with dialogue, by where they are met, with their full topics.'));
const byPlace = {};
for (const id of Object.keys(N)) { const p = ((npcAt[id] || [])[0] || {}).place || '(not placed)'; (byPlace[p] = byPlace[p] || []).push(id); }
for (const p of Object.keys(byPlace).sort((a, b) => placeName(a).localeCompare(placeName(b)))) {
  w(`\\section{${tex(P[p] ? placeName(p) : p)}}`);
  for (const id of byPlace[p]) npcBlock(id);
}

// Places.
w('\\chapter{Places}');
w(tex('Every town and dungeon, then the open world by cell: ways in and out, people, fights, writing, sights, choices, locks, chests and items.'));
const inner = Object.keys(P).filter((id) => !P[id].world).sort((a, b) => placeName(a).localeCompare(placeName(b)));
w('\\section{Towns and dungeons}');
for (const id of inner) placeBlock(id);
w('\\section{The open world}');
for (const id of Object.keys(P).filter((id) => P[id].world).sort((a, b) => P[a].world[1] - P[b].world[1] || P[a].world[0] - P[b].world[0])) placeBlock(id);

// Items.
w('\\chapter{Items in the quests and dialogue}');
const itemUse = {};
const use = (g, s) => { (itemUse[g] = itemUse[g] || new Set()).add(s); };
for (const th of things) {
  if (th.type === 'topic') { if (th.topic.gives && th.topic.gives.good) use(th.topic.gives.good, `given by ${npcRef(th.npc)}`); if (th.topic.takes) use(th.topic.takes, `taken by ${npcRef(th.npc)}`); condRequiresItems(th.topic.requires).forEach((g) => use(g, `needed to ask ${npcRef(th.npc)}`)); }
  if (th.type === 'legend') { if (th.def.kind === 'pickup') use(th.def.good, `lies in ${placeRef(th.place)}`); if (th.def.key) use(th.def.key, `opens ${tex(th.def.label)} in ${placeRef(th.place)}`); (th.def.alt || []).forEach((a) => { if (a.takes) use(a.takes, `used on ${tex(th.def.label)} in ${placeRef(th.place)}`); }); }
}
w('\\begin{description}[itemsep=1pt]');
for (const g of Object.keys(itemUse).sort((a, b) => goodName(a).localeCompare(goodName(b)))) w(`\\item[${tex(goodName(g))}] ${GOODS[g] && GOODS[g].blurb ? '\\emph{' + tex(GOODS[g].blurb) + '} ' : ''}${[...itemUse[g]].join('; ')}.`);
w('\\end{description}');

// Flags.
w('\\chapter{Flag index}');
w(tex('Every flag: what sets it and what reads it.'));
w('\\begin{description}[itemsep=0pt,font=\\normalfont\\ttfamily\\small]');
for (const f of [...new Set([...Object.keys(flagSet), ...Object.keys(flagRead)])].sort()) {
  w(`\\item[${tex(f)}]\\label{${lbl('flag', f)}} {\\small set by ${(flagSet[f] || []).map(thingText).join('; ') || 'nothing'}; read by ${(flagRead[f] || []).map(thingText).join('; ') || 'nothing'}.}`);
}
w('\\end{description}');

w('\\end{document}');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, L.join('\n') + '\n');
console.log(`${out}: ${Object.keys(Q).length} quests, ${links.length} links, ${Object.keys(N).length} people, ${Object.keys(P).length} places`);
