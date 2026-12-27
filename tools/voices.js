#!/usr/bin/env node
/*
 * How people talk, measured: the same counts on the Critical Role transcripts and on this game's own dialogue
 * (docs/world/VOICES.md reads them).
 *   node tools/voices.js                       the game: a row a people (and a row a speaker with --all)
 *   node tools/voices.js --who venril_npc,...  only these speakers, with their nearest neighbours in voice
 *   node tools/voices.js --crd3 <dir> [--words] [--sample <who>]
 *                                              the transcripts: <dir> is a checkout of github.com/RevanthRameshkumar/CRD3
 *                                              (CC BY-SA 4.0, not kept here). --words: each speaker's marked words.
 *                                              --sample: some lines of one speaker, to check the attribution
 *   --json out.json                            the table as data
 * In the transcripts a player counts as in character within two turns of an NPC's quoted line and with no rules talk in
 * the turn; an NPC is the quoted speech in the stretch of an episode where its name comes thick.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const has = (k) => argv.includes(k);

// ---- Counting --------------------------------------------------------------------------------------------------------
const count = (s, re) => (s.match(re) || []).length;
const wordsOf = (s) => s.toLowerCase().replace(/[’]/g, "'").match(/[a-z][a-z']*/g) || [];
const sentencesOf = (s) => s.replace(/\([^)]*\)/g, ' ').replace(/\.\.\.|…/g, '…').split(/(?<=[.!?…])["']?\s+|\s--\s/).map((x) => x.trim()).filter((x) => /[a-z]/i.test(x));
const CONTRACT = /\b\w+'(?:s|re|ve|ll|d|t|m)\b/gi;
const EXPAND = /\b(?:i am|i have|i will|i would|it is|that is|do not|does not|did not|is not|are not|was not|cannot|can not|will not|would not|could not|have not|you are|you have|you will|we are|we have|we will|they are|they have|there is|he is|she is)\b/gi;
const HEDGE = /\b(?:maybe|perhaps|probably|i think|i guess|i suppose|i believe|i'm not sure|sort of|kind of|might|possibly|seems?|as far as i know|i'd say|more or less|i imagine|if i recall)\b/gi;
const SURE = /\b(?:always|never|must|certainly|of course|definitely|surely|every|nobody|no one|everyone|all of|only)\b/gi;
const FIGURE = /\b(?:like an? |like the |as if|as though|like some|as \w+ as )/gi;
const SOFT = /\b(?:please|thank you|thanks|sorry|pardon|excuse me|forgive|i'd be grateful|if you'd like|if you don't mind|if you like)\b/gi;
const NAMING = /\b(?:friends?|darling|dear|love|sir|my lord|my lady|sweetheart|child|children|mate|lad|stranger|little one|travell?ers?|man|dude|boss|captain|honey|buddy)\b[,.!?]/gi;
const WHY = /\b(?:because|so that|which|although|though|unless|since|whether|until|while)\b/gi;
const FILLER = /\b(?:um|uh|well|you know|i mean|like,|oh|ah|hm+|er)\b/gi;

function measure(lines) {
  const text = lines.join('\n'), W = wordsOf(text), S = lines.flatMap(sentencesOf), n = W.length || 1, m = S.length || 1;
  const len = S.map((s) => wordsOf(s).length).filter(Boolean).sort((a, b) => a - b);
  const mean = len.reduce((a, b) => a + b, 0) / (len.length || 1);
  const per = (re) => 100 * count(text, re) / n;
  const first = (re) => 100 * S.filter((s) => re.test(s)).length / m;
  const c = count(text, CONTRACT), e = count(text, EXPAND);
  return {
    words: n, turn: n / lines.length, sent: mean, spread: Math.sqrt(len.reduce((a, b) => a + (b - mean) ** 2, 0) / (len.length || 1)),
    short: 100 * len.filter((l) => l <= 4).length / (len.length || 1), long: 100 * len.filter((l) => l >= 18).length / (len.length || 1),
    ask: first(/\?["']?$/), shout: first(/!["']?$/), trail: first(/…["']?$/),
    startI: first(/^["']?(?:I|I'\w+)\b/), startYou: first(/^["']?(?:you|you'\w+|your)\b/i), startJoin: first(/^["']?(?:and|but|so|or|because)\b/i),
    // A sentence that opens on neither its subject nor its verb: a place, a time, an object brought to the front.
    front: first(/^["']?(?:in|on|at|by|under|over|from|before|after|when|if|once|there|here|that|this|those|these|now|then|to|for|with|down|up|out|beyond|past|where|who|what)\b[^?]*[.!…]["']?$/i),
    contract: c + e ? 100 * c / (c + e) : 0,
    hedge: per(HEDGE), sure: per(SURE), figure: per(FIGURE), soft: per(SOFT), naming: per(NAMING), why: per(WHY), filler: per(FILLER),
    long7: 100 * W.filter((w) => w.replace(/'/g, '').length >= 8).length / n,
    self: 100 * W.filter((w) => /^(?:i|me|my|mine|i'\w+)$/.test(w)).length / n, we: 100 * W.filter((w) => /^(?:we|us|our|ours|we'\w+)$/.test(w)).length / n,
  };
}
const COLS = [['words', 'words', 0], ['turn', 'w/turn', 1], ['sent', 'w/sent', 1], ['spread', '±', 1], ['short', '≤4%', 0], ['long', '≥18%', 0], ['ask', '?%', 0], ['shout', '!%', 0], ['front', 'front%', 0],
  ['startI', 'I…%', 0], ['startYou', 'you…%', 0], ['startJoin', 'and/but%', 0], ['contract', "n't%", 0], ['hedge', 'hedge', 2], ['sure', 'sure', 2], ['figure', 'figure', 2], ['soft', 'soft', 2], ['why', 'why', 2], ['filler', 'filler', 2],
  ['long7', '8+ltr', 1], ['self', 'I/me', 1], ['we', 'we', 1]];
function table(rows) {
  const w = Math.max(...rows.map(([k]) => k.length), 8);
  console.log('who'.padEnd(w) + COLS.map(([, h]) => h.padStart(8)).join(''));
  for (const [k, v] of rows) console.log(k.padEnd(w) + COLS.map(([f, , d]) => v[f].toFixed(d).padStart(8)).join(''));
}

// Are the peoples told apart by how they talk? Each speaker is left out in turn and matched to the nearest people's mean
// over these counts (word choice plays no part). A people needs three speakers. Then the counts, by how far they spread
// between peoples against within one.
const APART = ['sent', 'spread', 'short', 'long', 'ask', 'shout', 'front', 'startI', 'startYou', 'startJoin', 'contract', 'hedge', 'sure', 'soft', 'why', 'filler', 'long7', 'self', 'we'];
function apart(rows, of) {
  const by = {};
  for (const [id] of rows) (by[of(id)] = by[of(id)] || []).push(id);
  const use = rows.filter(([id]) => of(id) && by[of(id)].length >= 3), D = Object.fromEntries(use), ids = use.map(([id]) => id);
  const V = [...new Set(ids.map(of))], avg = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  const Z = Object.fromEntries(ids.map((id) => [id, []]));
  for (const k of APART) {
    const all = ids.map((id) => D[id][k]), mu = avg(all), sd = Math.sqrt(avg(all.map((v) => (v - mu) ** 2))) || 1;
    for (const id of ids) Z[id].push(Math.max(-2.5, Math.min(2.5, (D[id][k] - mu) / sd)));
  }
  const mean = (l) => APART.map((_, x) => avg(l.map((id) => Z[id][x])));
  let first = 0, three = 0;
  for (const id of ids) {
    const rank = V.map((v) => { const c = mean(by[v].filter((j) => j !== id)); return [v, Z[id].reduce((a, b, x) => a + (b - c[x]) ** 2, 0)]; }).sort((a, b) => a[1] - b[1]).findIndex(([v]) => v === of(id));
    if (!rank) first++;
    if (rank < 3) three++;
  }
  const M = Object.fromEntries(V.map((v) => [v, mean(by[v])]));
  const F = APART.map((k, x) => {
    const b = V.reduce((a, v) => a + by[v].length * M[v][x] ** 2, 0) / (V.length - 1), w = ids.reduce((a, id) => a + (Z[id][x] - M[of(id)][x]) ** 2, 0) / (ids.length - V.length);
    return [k, b / w];
  }).sort((a, b) => b[1] - a[1]);
  const pc = (n) => (100 * n / ids.length).toFixed(0) + '%';
  console.log(`\nTold apart by structure alone: ${ids.length} speakers of ${V.length} peoples; the right people first ${pc(first)}, in the first three ${pc(three)} (chance ${(100 / V.length).toFixed(0)}% and ${(300 / V.length).toFixed(0)}%).`);
  console.log('Between peoples over within: ' + F.slice(0, 10).map(([k, f]) => `${k} ${f.toFixed(1)}`).join(', ') + '.');
}

// ---- The transcripts -------------------------------------------------------------------------------------------------
// Who each actor plays: [campaign, first episode, last]. Gaps are guests, stand-ins and characters a stretch short.
const CAST = {
  LAURA: [['Vex', 1, 1, 115], ['Jester', 2, 1, 99]], MARISHA: [['Keyleth', 1, 1, 115], ['Beau', 2, 1, 99]],
  SAM: [['Scanlan', 1, 1, 85], ['Taryon', 1, 86, 102], ['Nott', 2, 1, 99]], TRAVIS: [['Grog', 1, 1, 115], ['Fjord', 2, 1, 99]],
  TALIESIN: [['Percy', 1, 1, 115], ['Molly', 2, 1, 26], ['Caduceus', 2, 28, 99]], LIAM: [['Vax', 1, 1, 115], ['Caleb', 2, 1, 99]],
  ASHLEY: [['Pike', 1, 1, 115], ['Yasha', 2, 1, 99]], ORION: [['Tiberius', 1, 1, 28]],
};
// Matt Mercer's people: the episodes where each one holds the floor.
const NPCS = {
  Gilmore: ['Gilmore', 'C1E014', 'C1E058', 'C1E079'], Uriel: ['Uriel', 'C1E024', 'C1E026', 'C1E037', 'C1E039'], Kima: ['Kima', 'C1E007', 'C1E008', 'C1E053'], Allura: ['Allura', 'C1E014', 'C1E047', 'C1E073'],
  Victor: ['Victor', 'C1E057', 'C1E073'], Raishan: ['Raishan', 'C1E073', 'C1E080', 'C1E083'], Garmelie: ['Garmelie', 'C1E060', 'C1E061', 'C1E062'], "J'mon": ["J'mon", 'C1E065', 'C1E066', 'C1E109'],
  Shale: ['Shale', 'C1E055'], Senokir: ['Senokir', 'C1E075'], Syldor: ['Syldor', 'C1E060'], Yennen: ['Yennen', 'C1E035', 'C1E036', 'C1E097'],
  Pumat: ['Pumat', 'C2E011', 'C2E013', 'C2E018', 'C2E031'], Gentleman: ['Gentleman', 'C2E014', 'C2E030', 'C2E033'], Dolan: ['Dolan', 'C2E011', 'C2E013'], Trent: ['Trent', 'C2E018'], Algar: ['Algar', 'C2E034', 'C2E035'],
  Orly: ['Orly', 'C2E036', 'C2E041', 'C2E043'], Avantika: ['Avantika', 'C2E038', 'C2E041', 'C2E042'], 'Plank King': ['Plank King', 'C2E043'], Bryce: ['Bryce', 'C2E006', 'C2E008', 'C2E013'], Gustav: ['Gustav', 'C2E001', 'C2E002', 'C2E004'],
};
const RULES = /\b(?:roll(?:ed|s|ing)?|d(?:4|6|8|10|12|20|100)|dice|die|modifier|advantage|disadvantage|natural|armor class|ac|hit points?|damage|spell slots?|slots?|initiative|bonus action|saving throw|checks?|stealth|perception|insight|persuasion|deception|intimidation|investigation|proficien\w+|inspiration|plus \w+|level|long rest|short rest|dm|matt|episode|twitch|camera|guys at home|laura|sam|liam|travis|marisha|taliesin|ashley|orion|\d+)\b/i;

function transcripts(dir) {
  const at = path.join(dir, 'data', 'cleaned data');
  const eps = {};
  for (const f of fs.readdirSync(at).filter((x) => x.endsWith('.json')).sort()) {
    const d = JSON.parse(fs.readFileSync(path.join(at, f), 'utf8'));
    eps[f.replace('.json', '')] = d.TURNS.map((t) => [t.NAMES, t.UTTERANCES.join(' ')]);
  }
  const lines = {}, replies = {};
  const add = (o, who, s) => { (o[who] = o[who] || []).push(s); };
  const quoted = (u) => (u.match(/"([^"]{2,})"/g) || []).map((q) => q.slice(1, -1).trim());
  for (const [ep, turns] of Object.entries(eps)) {
    const camp = +ep[1], num = +ep.slice(3);
    const npc = turns.map(([n, u]) => (n.length === 1 && n[0] === 'MATT' ? quoted(u) : []));
    npc.forEach((q, i) => {
      if (q.length) add(lines, `Matt, NPCs C${camp}`, q.join(' '));
    });
    turns.forEach(([n, u], i) => {
      if (n.length !== 1 || !CAST[n[0]] || RULES.test(u) || wordsOf(u).length < 3) return;
      let near = false;
      for (let k = Math.max(0, i - 2); k <= i + 2 && !near; k++) if (npc[k] && npc[k].length) near = true;
      if (!near) return;
      const c = CAST[n[0]].find(([, cc, a, b]) => cc === camp && num >= a && num <= b);
      if (!c) return;
      add(lines, c[0], u);
      if (i && npc[i - 1].length && /\?$/.test(npc[i - 1][npc[i - 1].length - 1])) add(replies, c[0], u);
    });
    for (const [who, [name, ...where]] of Object.entries(NPCS)) {
      if (!where.includes(ep)) continue;
      const hits = turns.map(([, u], i) => (u.includes(name) ? i : -1)).filter((i) => i >= 0);
      let run = [];
      const flush = () => { if (run.length >= 5) for (let i = Math.max(0, run[0] - 4); i <= Math.min(turns.length - 1, run[run.length - 1] + 12); i++) if (npc[i].length) add(lines, who, npc[i].join(' ')); run = []; };
      for (const h of hits) { if (run.length && h - run[run.length - 1] > 45) flush(); run.push(h); }
      flush();
    }
  }
  return { lines, replies };
}

// Words a speaker uses more than the rest do (log-odds with the whole as the prior, Monroe et al. 2008).
function marked(lines, min = 6, top = 26) {
  const C = {}, all = {}, N = {};
  let total = 0;
  for (const [k, l] of Object.entries(lines)) { C[k] = {}; N[k] = 0; for (const w of wordsOf(l.join(' '))) { C[k][w] = (C[k][w] || 0) + 1; all[w] = (all[w] || 0) + 1; N[k]++; total++; } }
  const out = {}, a0 = 500;
  for (const k of Object.keys(C)) {
    const z = [];
    for (const [w, y] of Object.entries(C[k])) {
      if (y < min) continue;
      const aw = a0 * all[w] / total, yo = all[w] - y, no = total - N[k];
      const d = Math.log((y + aw) / (N[k] + a0 - y - aw)) - Math.log((yo + aw) / (no + a0 - yo - aw));
      z.push([w, d / Math.sqrt(1 / (y + aw) + 1 / (yo + aw))]);
    }
    out[k] = z.sort((a, b) => b[1] - a[1]).slice(0, top).map(([w]) => w);
  }
  return out;
}

// ---- This game's people ----------------------------------------------------------------------------------------------
function gameLines() {
  const cwd = process.cwd();
  process.chdir(path.join(repo, 'tests')); require(path.join(repo, 'tests/load.js')); process.chdir(cwd);
  const W = globalThis.BBB.Content.world, by = {}, voice = {};
  for (const [id, n] of Object.entries(W.npcs)) {
    const l = [n.greeting, ...(n.topics || []).map((t) => t.text)].filter(Boolean).map((s) => s.replace(/\([^)]*\)/g, ' ').replace(/"/g, ' ').trim()).filter((s) => /[a-z]/i.test(s));
    if (l.length) by[id] = l;
    voice[id] = n.voice || '-';
  }
  return { by, voice };
}
const SHAPE = ['sent', 'short', 'long', 'ask', 'shout', 'front', 'startI', 'startJoin', 'contract', 'hedge', 'sure', 'figure', 'soft', 'why', 'filler', 'long7', 'self', 'we'];
function neighbours(M) {
  const ids = Object.keys(M), mu = {}, sd = {};
  for (const f of SHAPE) { const v = ids.map((k) => M[k][f]); mu[f] = v.reduce((a, b) => a + b, 0) / v.length; sd[f] = Math.sqrt(v.reduce((a, b) => a + (b - mu[f]) ** 2, 0) / v.length) || 1; }
  const dist = (a, b) => Math.sqrt(SHAPE.reduce((s, f) => s + ((M[a][f] - M[b][f]) / sd[f]) ** 2, 0) / SHAPE.length);
  return { dist, near: (k, n = 3) => ids.filter((x) => x !== k).map((x) => [x, dist(k, x)]).sort((a, b) => a[1] - b[1]).slice(0, n) };
}

// ---- Run ---------------------------------------------------------------------------------------------------------------
const out = {};
if (opt('--crd3')) {
  const { lines, replies } = transcripts(opt('--crd3'));
  if (opt('--sample')) { const l = lines[opt('--sample')] || []; for (let i = 0; i < l.length; i += Math.max(1, Math.floor(l.length / 40))) console.log('- ' + l[i].slice(0, 400)); process.exit(0); }
  const M = Object.fromEntries(Object.entries(lines).map(([k, l]) => [k, measure(l)]));
  table(Object.entries(M));
  console.log('\nAnswers to a direct question (the turn right after an NPC asks one)');
  const kinds = { yes: /^(?:yes|yeah|yep|aye|sure|of course|indeed|ja\b|correct|absolutely|we (?:do|are|have)|i (?:do|am|have)\b)/i, no: /^(?:no\b|nope|nah|not |never|nein)/i, back: /\?["']?$/, unsure: /\b(?:i don't know|not sure|maybe|perhaps|i think|i guess|depends|hard to say)\b/i, stall: /^(?:um|uh|well|oh|ah|hm|er|so|look|listen|okay)\b/i };
  const A = Object.fromEntries(Object.entries(replies).filter(([, l]) => l.length >= 40).map(([k, l]) => [k, { n: l.length, words: l.reduce((s, x) => s + wordsOf(x).length, 0) / l.length, ...Object.fromEntries(Object.entries(kinds).map(([f, re]) => [f, 100 * l.filter((x) => re.test(x.trim())).length / l.length])) }]));
  for (const [k, v] of Object.entries(A)) console.log(k.padEnd(10) + Object.entries(v).map(([f, x]) => `${f} ${x.toFixed(f === 'words' ? 1 : 0)}`.padStart(12)).join(''));
  if (has('--words')) { const mk = marked(lines); console.log('\nMarked words'); for (const [k, l] of Object.entries(mk)) console.log(`${k}: ${l.join(' ')}`); }
  Object.assign(out, { speakers: M, answers: A });
} else {
  const { by, voice } = gameLines();
  const M = Object.fromEntries(Object.entries(by).map(([k, l]) => [k, measure(l)]));
  if (opt('--who')) {
    const N = neighbours(M);
    const who = opt('--who').split(',');
    table(who.map((k) => [k, M[k]]));
    for (const k of who) console.log(`${k}: nearest ${N.near(k).map(([x, d]) => `${x} ${d.toFixed(2)}`).join(', ')}`);
  } else {
    const groups = {};
    for (const [k, l] of Object.entries(by)) (groups[voice[k]] = groups[voice[k]] || []).push(...l);
    table(Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0])).map(([k, l]) => [k, measure(l)]));
    if (has('--all')) { console.log(''); table(Object.entries(M)); }
    const big = Object.fromEntries(Object.entries(M).filter(([, v]) => v.words >= 80)), N = neighbours(big), ids = Object.keys(big);
    let s = 0, c = 0;
    for (let i = 0; i < ids.length; i++) for (let j = 0; j < i; j++) { s += N.dist(ids[i], ids[j]); c++; }
    const near = ids.map((k) => N.near(k, 1)[0][1]);
    const raw = (f) => { const v = ids.map((k) => big[k][f]), mu = v.reduce((a, b) => a + b, 0) / v.length; return `${f} ${mu.toFixed(1)} ± ${Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / v.length).toFixed(1)}`; };
    console.log(`\n${ids.length} speakers of 80 words or more. Spread between them: ${['sent', 'short', 'long', 'ask', 'shout', 'front', 'startI', 'contract', 'hedge', 'figure', 'soft', 'self', 'long7'].map(raw).join('; ')}`);
    console.log(`Mean distance ${(s / c).toFixed(2)}; nearest neighbour ${(near.reduce((a, b) => a + b, 0) / near.length).toFixed(2)} (in standard deviations, over ${SHAPE.length} counts).`);
    apart(Object.entries(M).filter(([, v]) => v.words >= 60), (id) => (voice[id] === '-' ? null : voice[id]));
  }
  Object.assign(out, { speakers: M });
}
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(out, null, 1));
