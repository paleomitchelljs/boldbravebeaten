/* The feat trees, drawn: tabs for the trees (grouped by the setting each serves), the chosen tree as a graph (its root
 * across the top, a column for each branch, a row for each tier), lines from each feat to what it needs, and a card for
 * the feat picked. The tabs are two rows: the six settings, then the trees of the one chosen; a mark shows where
 * there is something to train now. The graph narrows its cards to fit the window before it scrolls. Used by the Training Yard and camp (to train), the sheet (to read) and character creation (to add).
 *
 * UI.FeatTree.view(opts): opts = { c, tree, sel, onTree(id), onSel(id), feats(tree) → the feats to show,
 *   can(f) → {ok, reason} (whether it could be taken now), action(f) → an element for the card (a Train button),
 *   room: the widest the graph may be, px (the modal's width; 760) }. */
(function (G) {
  'use strict';
  const UI = G.UI;
  const { h } = UI;
  const C = G.Character;
  const NS = 'http://www.w3.org/2000/svg';

  const GROUPS = [['body', 'Body'], ['combat', 'Combat'], ['sneaking', 'Sneaking'], ['talking', 'Talking'], ['exploring', 'Exploring'], ['magic', 'Magic']];
  const TIERS = ['novice', 'apprentice', 'adept', 'expert', 'master'];
  const WMAX = 132, WMIN = 92, H = 50, GX = 14, GY = 28, PAD = 10, HEAD = 34, AXIS = 22;

  const trees = () => G.DATA.TREES;
  const featsOf = (treeId) => Object.values(G.DATA.FEATS).filter((f) => f.tree === treeId);

  // The branch a character has gone furthest down in each tree: what they are becoming.
  function paths(c) {
    const out = [];
    for (const t of trees()) {
      let best = null;
      for (const b of t.branches) {
        let n = 0, cap = null;
        for (const f of featsOf(t.id)) if (f.branch === b.id && C.rank(c, f.id)) { n += C.rank(c, f.id); if (f.capstone) cap = f; }
        if (n && (!best || n > best.n || (cap && !best.cap))) best = { tree: t, branch: b, n, cap };
      }
      if (best) out.push(best);
    }
    return out.sort((a, b) => (b.cap ? 1 : 0) - (a.cap ? 1 : 0) || b.n - a.n);
  }

  function state(c, f, can) {
    const rk = C.rank(c, f.id);
    if (rk >= f.ranks.length) return 'maxed';
    if (!f.auto) return rk ? 'owned unbuilt' : 'unbuilt';
    if (C.closedBy(c, f.id)) return 'closed';
    const ok = can(f).ok;
    if (rk) return ok ? 'owned open' : 'owned';
    return ok ? 'open' : 'locked';
  }

  // Rows and columns. A feat's row is the tier its first rank needs, pushed down below anything in its branch it
  // requires; feats sharing a branch and a row sit side by side.
  // `stack` (a phone: the branches side by side are wider than the window at the narrowest cards): each branch under
  // the one before, its own head and tier rows (ISSUES F16).
  function layout(tree, feats, W, stack) {
    W = W || WMAX;
    const shown = new Set(feats.map((f) => f.id));
    const byId = {};
    for (const f of feats) byId[f.id] = f;
    const root = feats.filter((f) => !f.branch);
    const row = {};
    const rowOf = (f, seen) => {
      if (row[f.id] != null) return row[f.id];
      let r = Math.max(0, TIERS.indexOf(f.ranks[0]));
      seen = seen || new Set();
      seen.add(f.id);
      for (const g of f.requires) for (const s of g) {
        const q = byId[C.parseReq(s).id];
        if (q && q.branch && q.branch === f.branch && !seen.has(q.id)) r = Math.max(r, rowOf(q, seen) + 1);
      }
      return (row[f.id] = r);
    };
    const branches = tree.branches.map((b) => ({ b, feats: feats.filter((f) => f.branch === b.id) })).filter((x) => x.feats.length);
    const pos = {};
    let x = AXIS + PAD, rows = 0;
    const top = PAD + (root.length ? H + GY : 0) + HEAD;
    const heads = [];
    if (stack) {
      const axis = [];
      let y = top, width = AXIS + PAD * 2 + root.length * (W + GX) - GX;
      for (const { b, feats: fs } of branches) {
        const cells = {};
        for (const f of fs) (cells[rowOf(f)] = cells[rowOf(f)] || []).push(f);
        const used = Object.keys(cells).map(Number).sort((p, q) => p - q);
        const wide = Math.max(1, ...Object.values(cells).map((l) => l.length));
        const span = wide * W + (wide - 1) * GX;
        heads.push({ b, x: AXIS + PAD, y: y - HEAD, w: span, n: fs.length });
        used.forEach((r, k) => {
          const list = cells[r], off = (span - (list.length * W + (list.length - 1) * GX)) / 2, ry = y + k * (H + GY);
          list.forEach((f, i) => { pos[f.id] = { x: AXIS + PAD + off + i * (W + GX), y: ry }; });
          axis.push({ y: ry, r });
        });
        width = Math.max(width, AXIS + PAD * 2 + span);
        y += used.length * (H + GY) + HEAD;
      }
      root.forEach((f, i) => { pos[f.id] = { x: AXIS + PAD + i * (W + GX), y: PAD }; });
      return { W, pos, heads, top, rows: 0, axis, width, height: y - HEAD - GY + PAD, shown, rootY: root.length ? PAD : null, stack: true };
    }
    for (const { b, feats: fs } of branches) {
      const cells = {};
      for (const f of fs) (cells[rowOf(f)] = cells[rowOf(f)] || []).push(f);
      const width = Math.max(1, ...Object.values(cells).map((l) => l.length));
      const span = width * W + (width - 1) * GX;
      heads.push({ b, x, w: span, n: fs.length });
      for (const [r, list] of Object.entries(cells)) {
        const off = (span - (list.length * W + (list.length - 1) * GX)) / 2;
        list.forEach((f, i) => { pos[f.id] = { x: x + off + i * (W + GX), y: top + Number(r) * (H + GY) }; });
        rows = Math.max(rows, Number(r) + 1);
      }
      x += span + GX * 2;
    }
    const width = Math.max(x - GX * 2 + PAD, AXIS + PAD * 2 + root.length * (W + GX));
    root.forEach((f, i) => { pos[f.id] = { x: AXIS + PAD + i * (W + GX), y: PAD }; });
    return { W, pos, heads, top, rows, width, height: top + rows * (H + GY) - GY + PAD, shown, rootY: root.length ? PAD : null };
  }

  // A line from a (what is needed) down to b. Straight down a curve when no other card lies between; else round the
  // cards (ISSUES F16: lines ran behind them). Returns the path's points (a curve: 2).
  const crosses = (r, x0, x1, y0, y1, W) => r.x < Math.max(x0, x1) && r.x + W > Math.min(x0, x1) && r.y < Math.max(y0, y1) && r.y + H > Math.min(y0, y1);
  function route(a, b, W, cards) {
    // Stacked (a phone), a need can sit below what needs it: joined bottom of the upper to top of the lower.
    if (a.y > b.y) return route(b, a, W, cards).reverse();
    const x1 = a.x + W / 2, y1 = a.y + H, x2 = b.x + W / 2, y2 = b.y;
    const others = cards.filter((r) => r !== a && r !== b);
    if (!others.some((r) => crosses(r, x1 - 2, x2 + 2, y1, y2, W) || crosses(r, x2 - 2, x1 + 2, y1, y2, W))) return [[x1, y1], [x2, y2]];
    // Row by row: through each row between, at the nearest gap clear of its cards (toward b), turning in the row gaps.
    const hits = (r, x) => r.x - 2 < x && x < r.x + W + 2;
    const rows = [...new Set(others.filter((r) => r.y >= y1 && r.y + H <= y2).map((r) => r.y))].sort((p, q) => p - q);
    const pts = [[x1, y1]];
    let x = x1;
    for (const ry of rows) {
      const inRow = others.filter((r) => r.y === ry);
      const gy = ry - GY / 2;
      pts.push([x, gy]);
      if (inRow.some((r) => hits(r, x))) {
        const cands = [x2].concat(...inRow.map((r) => [r.x - GX / 2, r.x + W + GX / 2])).filter((c) => !inRow.some((r) => hits(r, c)));
        x = cands.sort((p, q) => Math.abs(p - x) + Math.abs(p - x2) - Math.abs(q - x) - Math.abs(q - x2))[0] ?? x;
        pts.push([x, gy]);
      }
    }
    pts.push([x, y2 - GY / 2], [x2, y2 - GY / 2], [x2, y2]);
    return pts.filter((q, k) => !k || q[0] !== pts[k - 1][0] || q[1] !== pts[k - 1][1]);
  }
  function line(svg, a, b, cls, W, cards) {
    const p = document.createElementNS(NS, 'path');
    const pts = route(a, b, W, cards || []);
    if (pts.length === 2) {
      const [[x1, y1], [x2, y2]] = pts, my = (y1 + y2) / 2;
      p.setAttribute('d', `M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}`);
    } else p.setAttribute('d', 'M' + pts.map((q) => q.join(' ')).join(' L'));
    p.setAttribute('class', cls);
    svg.appendChild(p);
  }

  function graph(o, tree, feats) {
    const c = o.c;
    // Narrow the cards until the tree fits what the window gives it (o.width, or the modal's share of the window).
    const room = o.width || (typeof window !== 'undefined' && window.innerWidth ? Math.min(window.innerWidth * 0.96, o.room || 760) - 36 : 0);
    let L = layout(tree, feats);
    if (room && L.width > room) L = layout(tree, feats, Math.max(WMIN, Math.floor(WMAX * (room / L.width))));
    if (room && L.width > room) L = layout(tree, feats, WMIN);
    if (room && L.width > room) { L = layout(tree, feats, WMAX, true); if (L.width > room) L = layout(tree, feats, Math.max(WMIN, Math.floor(WMAX * (room / L.width))), true); }
    const W = L.W;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ft-lines');
    svg.setAttribute('width', L.width);
    svg.setAttribute('height', L.height);
    svg.setAttribute('aria-hidden', 'true');
    const cards = Object.values(L.pos);
    for (const f of feats) for (const g of f.requires) for (const s of g) {
      const r = C.parseReq(s);
      if (!r.id || !L.pos[r.id] || !L.pos[f.id]) continue;
      line(svg, L.pos[r.id], L.pos[f.id], 'ft-line' + (C.rank(c, r.id) >= r.rank ? ' met' : '') + (g.length > 1 ? ' alt' : ''), W, cards);
    }
    const nodes = feats.map((f) => {
      const p = L.pos[f.id];
      const rk = C.rank(c, f.id);
      const st = state(c, f, o.can);
      return h('button', {
        class: `ft-node ${st}${f.capstone ? ' cap' : ''}${o.sel === f.id ? ' sel' : ''}`, style: { left: p.x + 'px', top: p.y + 'px', width: W + 'px', height: H + 'px' },
        title: f.effect, 'aria-pressed': o.sel === f.id ? 'true' : 'false', onclick: () => o.onSel(f.id),
      },
      h('span', { class: 'ft-name' }, f.capstone ? '★ ' : '', f.name),
      h('span', { class: 'ft-pips' }, f.ranks.map((r, i) => h('i', { class: i < rk ? 'on' : '' }))));
    });
    const heads = L.heads.map((x) => h('div', { class: 'ft-head', style: { left: x.x + 'px', top: (x.y != null ? x.y : L.top - HEAD) + 'px', width: x.w + 'px' }, title: x.b.blurb }, x.b.name));
    const axis = [];
    const rowsAt = L.axis || Array.from({ length: L.rows }, (_, r) => ({ y: L.top + r * (H + GY), r }));
    for (const { y, r } of rowsAt) axis.push(h('div', { class: 'ft-axis', style: { top: y + 'px', height: H + 'px' }, title: TIERS[r] || '' }, r < TIERS.length ? C.roman(r + 1) : ''));
    if (L.rootY != null) axis.push(h('div', { class: 'ft-axis root', style: { top: L.rootY + 'px', height: H + 'px' } }, '◆'));
    return h('div', { class: 'ft-scroll' }, h('div', { class: 'ft-graph', style: { width: L.width + 'px', height: L.height + 'px' } }, svg, axis, heads, nodes));
  }

  function card(o, f) {
    const c = o.c;
    const rk = C.rank(c, f.id);
    const tree = trees().find((t) => t.id === f.tree);
    const br = tree.branches.find((b) => b.id === f.branch);
    const T = G.CONFIG.tierThresholds;
    const sk = C.featSkill(f);
    const skName = sk ? ((G.Skills.skillDefs()[sk] || {}).name || sk) : null;
    const reqs = f.requires.map((g) => {
      const met = g.some((s) => C.reqMet(c, s));
      return h('li', { class: met ? 'met' : '' }, met ? '✓ ' : '✗ ', C.reqText(g));
    });
    const tierAt = (i) => sk ? `${f.ranks[i]} (${skName} ${G.CONFIG.skills.tiers[f.ranks[i]]})` : `${f.ranks[i]} (${T[f.ranks[i]]} in ${tree.name})`;
    const closed = C.closedBy(c, f.id);
    const chk = o.can(f);
    return h('div', { class: 'ft-card panel stack tight' },
      h('div', { class: 'row spread' }, h('b', null, f.name), h('span', { class: 'row' },
        f.capstone ? h('span', { class: 'chip warn', title: 'One capstone to a tree: taking it closes the others.' }, '★ Capstone') : null,
        h('span', { class: 'chip' }, br ? br.name : 'Root'))),
      h('p', null, f.effect),
      !f.auto ? h('p', { class: 'small warn' }, 'Not in the game yet: it does nothing.') : null,
      h('div', { class: 'small muted' }, f.ranks.length > 1 ? `Rank ${rk} of ${f.ranks.length}. Next: ${rk < f.ranks.length ? tierAt(rk) : '—'}` : rk ? 'Taken.' : `Needs ${tierAt(0)}`),
      reqs.length ? h('ul', { class: 'ft-reqs small' }, reqs) : null,
      closed ? h('p', { class: 'small warn' }, `Closed: ${G.DATA.FEATS[closed].name} is their capstone here.`) : null,
      !chk.ok && !closed && rk < f.ranks.length && f.auto ? h('p', { class: 'small muted' }, chk.reason) : null,
      o.action ? o.action(f) : null);
  }

  // Something in this tree could be trained now.
  const ready = (o, t) => !!o.can && o.feats(t).some((f) => f.auto && C.rank(o.c, f.id) < f.ranks.length && !C.closedBy(o.c, f.id) && o.can(f).ok);

  function tabs(o, shown) {
    const c = o.c;
    const groupOf = (t) => t.group || 'combat';
    const cur = groupOf(shown.find((t) => t.id === o.tree) || shown[0]);
    const mark = () => h('span', { class: 'ft-ready', title: 'Something here can be trained now' }, '●');
    const groups = GROUPS.map(([g, name]) => {
      const ts = shown.filter((t) => groupOf(t) === g);
      if (!ts.length) return null;
      const n = ts.reduce((a, t) => a + C.treeCount(c, t.id), 0);
      // Into a setting: the tree there the character has gone furthest in.
      const first = ts.slice().sort((a, b) => C.treeCount(c, b.id) - C.treeCount(c, a.id))[0];
      return h('button', { class: 'tab ft-gtab' + (cur === g ? ' active' : '') + (n ? ' has' : ''), onclick: () => o.onTree(first.id) }, name, n ? h('span', { class: 'ft-count' }, String(n)) : null, ts.some((t) => ready(o, t)) ? mark() : null);
    });
    const row = shown.filter((t) => groupOf(t) === cur).map((t) => {
      const n = C.treeCount(c, t.id);
      const tip = t.skill ? `${(G.Skills.skillDefs()[t.skill] || {}).name || t.skill} ${C.skill(c, t.skill)}` : `${C.tierName(C.tierCount(c, t.id))} tier`;
      return h('button', { class: 'small ft-tab' + (o.tree === t.id ? ' selected' : '') + (n ? ' has' : ''), title: `${t.attrs} · ${tip}`, onclick: () => o.onTree(t.id) }, t.name, n ? h('span', { class: 'ft-count' }, String(n)) : null, ready(o, t) ? mark() : null);
    });
    return h('div', { class: 'ft-tabs' }, h('div', { class: 'tabs ft-groups' }, groups), h('div', { class: 'row wrap ft-trees' }, row));
  }

  function pathLine(c) {
    const p = paths(c);
    if (!p.length) return null;
    return h('div', { class: 'ft-paths row wrap small' }, h('span', { class: 'label' }, 'Path'),
      p.slice(0, 4).map((x) => h('span', { class: 'chip' + (x.cap ? ' warn' : ''), title: `${x.tree.name}: ${x.branch.blurb}` }, (x.cap ? '★ ' : '') + x.branch.name)));
  }

  function view(o) {
    const shown = trees().filter((t) => o.feats(t).length);
    if (!shown.length) return h('p', { class: 'muted' }, 'No feats to show.');
    // Nothing chosen yet: the tree the character has gone furthest in.
    const tree = shown.find((t) => t.id === o.tree) || shown.slice().sort((a, b) => C.treeCount(o.c, b.id) - C.treeCount(o.c, a.id))[0];
    const feats = o.feats(tree);
    const sel = feats.find((f) => f.id === o.sel);
    return h('div', { class: 'feattree stack' },
      tabs(Object.assign({}, o, { tree: tree.id }), shown),
      h('div', { class: 'row spread small muted' }, h('span', null, `${tree.name} · ${tree.attrs}`), h('span', null, `${C.tierName(C.tierCount(o.c, tree.id))} tier · ${C.treeCount(o.c, tree.id)} taken`)),
      graph(o, tree, feats),
      sel ? card(o, sel) : h('p', { class: 'small muted' }, 'Pick a feat to see what it does. ★ marks a capstone: one to a tree.'));
  }

  UI.FeatTree = { view, paths, pathLine, layout, route };
})(globalThis.BBB);
